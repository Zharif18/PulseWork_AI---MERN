const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { app } = require('../index');
const User = require('../models/User');
const config = require('../config/env');

let mongoServer;
let memberToken;
let adminToken;
let memberId;
let createdTaskId;
let uploadedAttachmentId;
let uploadedFilename;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('Admin@123', salt);
  await User.create({
    name: 'Admin User',
    workspaceName: 'HQ',
    email: 'admin@test.com',
    password: hash,
    role: 'admin',
  });
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

test('Auth: signup hashes password, omits password from response, and issues JWT', async () => {
  const res = await request(app).post('/api/v1/auth/signup').send({
    name: 'Test Member',
    workspaceName: 'Engineering',
    email: 'member@test.com',
    password: 'Password123',
    role: 'admin', // Ensure public signup ignores client-supplied role escalation
  });

  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.email, 'member@test.com');
  assert.equal(res.body.user.role, 'member');
  assert.equal(res.body.user.password, undefined);

  memberToken = res.body.token;
  memberId = res.body.user._id;

  const dbUser = await User.findById(memberId).select('+password');
  assert.notEqual(dbUser.password, 'Password123');
  assert.equal(await bcrypt.compare('Password123', dbUser.password), true);
});

test('Auth: login rejects bad password with 401 and returns JWT on valid credentials', async () => {
  const badRes = await request(app).post('/api/v1/auth/login').send({
    email: 'member@test.com',
    password: 'WrongPassword',
  });
  assert.equal(badRes.status, 401);
  assert.equal(badRes.body.message, 'Invalid email or password');

  const adminRes = await request(app).post('/api/v1/auth/login').send({
    email: 'admin@test.com',
    password: 'Admin@123',
  });
  assert.equal(adminRes.status, 200);
  assert.equal(adminRes.body.user.role, 'admin');
  assert.equal(adminRes.body.user.password, undefined);
  adminToken = adminRes.body.token;
});

test('Auth: /me requires authentication and returns current user', async () => {
  const unauth = await request(app).get('/api/v1/auth/me');
  assert.equal(unauth.status, 401);

  const meRes = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${memberToken}`);
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.email, 'member@test.com');
  assert.equal(meRes.body.user.password, undefined);
});

test('RBAC: member receives 403 on /api/v1/admin/users while admin receives paginated list', async () => {
  const forbidden = await request(app)
    .get('/api/v1/admin/users')
    .set('Authorization', `Bearer ${memberToken}`);
  assert.equal(forbidden.status, 403);

  const ok = await request(app)
    .get('/api/v1/admin/users?page=1&limit=10')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.users.length, 2);
  assert.equal(ok.body.pagination.total, 2);
  ok.body.users.forEach((u) => assert.equal(u.password, undefined));
});

test('Tasks CRUD: enforces 3-120 char title validation, filters, updates, and AI endpoints', async () => {
  const tooShort = await request(app)
    .post('/api/v1/tasks')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({ title: 'ab' });
  assert.equal(tooShort.status, 400);
  assert.equal(tooShort.body.message, 'Title must be 3-120 characters');

  const created = await request(app)
    .post('/api/v1/tasks')
    .set('Authorization', `Bearer ${memberToken}`)
    .send({
      title: 'Prepare Q4 report',
      description: 'Quarterly KPIs and summary',
      status: 'To do',
      priority: 'High',
      dueDate: '05-12-2026',
    });
  assert.equal(created.status, 201);
  createdTaskId = created.body.task._id;

  const listed = await request(app)
    .get('/api/v1/tasks?status=To+do&priority=High')
    .set('Authorization', `Bearer ${memberToken}`);
  assert.equal(listed.status, 200);
  assert.equal(listed.body.tasks.length, 1);
  assert.ok(listed.body.activities.length >= 1);

  const updated = await request(app)
    .patch(`/api/v1/tasks/${createdTaskId}`)
    .set('Authorization', `Bearer ${memberToken}`)
    .send({ status: 'Doing', priority: 'Urgent' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.task.status, 'Doing');
  assert.equal(updated.body.task.priority, 'Urgent');

  const summaryRes = await request(app)
    .post(`/api/v1/tasks/${createdTaskId}/summarize`)
    .set('Authorization', `Bearer ${memberToken}`);
  assert.equal(summaryRes.status, 200);
  assert.ok(summaryRes.body.summary.includes('Prepare Q4 report'));

  const askRes = await request(app)
    .post(`/api/v1/tasks/${createdTaskId}/ask`)
    .set('Authorization', `Bearer ${memberToken}`)
    .send({ question: 'What is the priority?' });
  assert.equal(askRes.status, 200);
  assert.ok(askRes.body.answer.length > 0);
});

test('Attachments: rejects invalid MIME / >5MB files, accepts PNG, and deletes file on disk', async () => {
  const badMime = await request(app)
    .post(`/api/v1/tasks/${createdTaskId}/attachments`)
    .set('Authorization', `Bearer ${memberToken}`)
    .attach('file', Buffer.from('plain text'), {
      filename: 'notes.txt',
      contentType: 'text/plain',
    });
  assert.equal(badMime.status, 400);

  const oversized = await request(app)
    .post(`/api/v1/tasks/${createdTaskId}/attachments`)
    .set('Authorization', `Bearer ${memberToken}`)
    .attach('file', Buffer.alloc(5 * 1024 * 1024 + 10, 1), {
      filename: 'huge.png',
      contentType: 'image/png',
    });
  assert.equal(oversized.status, 400);

  // Minimal valid 1x1 PNG bytes
  const pngBuffer = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
    'hex'
  );
  const uploadRes = await request(app)
    .post(`/api/v1/tasks/${createdTaskId}/attachments`)
    .set('Authorization', `Bearer ${memberToken}`)
    .attach('file', pngBuffer, {
      filename: 'report.png',
      contentType: 'image/png',
    });
  assert.equal(uploadRes.status, 201);
  assert.equal(uploadRes.body.task.attachments.length, 1);

  const att = uploadRes.body.task.attachments[0];
  uploadedAttachmentId = att._id;
  uploadedFilename = att.filename;
  const diskPath = path.join(config.uploadsDir, uploadedFilename);
  assert.equal(fs.existsSync(diskPath), true);

  const delAtt = await request(app)
    .delete(`/api/v1/tasks/${createdTaskId}/attachments/${uploadedAttachmentId}`)
    .set('Authorization', `Bearer ${memberToken}`);
  assert.equal(delAtt.status, 200);
  assert.equal(delAtt.body.task.attachments.length, 0);
  assert.equal(fs.existsSync(diskPath), false);

  // Also test deleting task cleans up any remaining attachment on disk
  const secondUpload = await request(app)
    .post(`/api/v1/tasks/${createdTaskId}/attachments`)
    .set('Authorization', `Bearer ${memberToken}`)
    .attach('file', pngBuffer, {
      filename: 'chart.png',
      contentType: 'image/png',
    });
  const secondFilename = secondUpload.body.task.attachments[0].filename;
  const secondPath = path.join(config.uploadsDir, secondFilename);
  assert.equal(fs.existsSync(secondPath), true);

  const delTask = await request(app)
    .delete(`/api/v1/tasks/${createdTaskId}`)
    .set('Authorization', `Bearer ${memberToken}`);
  assert.equal(delTask.status, 200);
  assert.equal(fs.existsSync(secondPath), false);
});

test('Auth: logout invalidates active token context', async () => {
  const logoutRes = await request(app)
    .post('/api/v1/auth/logout')
    .set('Authorization', `Bearer ${memberToken}`);
  assert.equal(logoutRes.status, 200);

  const afterLogout = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${memberToken}`);
  assert.equal(afterLogout.status, 401);
});
