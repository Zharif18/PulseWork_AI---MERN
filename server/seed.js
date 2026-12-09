const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Task = require('./models/Task');
const Activity = require('./models/Activity');

async function seed() {
  await connectDB();

  const adminEmail = 'admin@pulseworks.ai';
  const memberEmail = 'member@pulseworks.ai';

  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('Admin@123', salt);
  const memberPasswordHash = await bcrypt.hash('Member@123', salt);

  const admin = await User.findOneAndUpdate(
    { email: adminEmail },
    {
      name: 'PulseWorks Admin',
      workspaceName: 'Engineering Team',
      email: adminEmail,
      password: adminPasswordHash,
      role: 'admin',
    },
    { upsert: true, new: true }
  );

  const member = await User.findOneAndUpdate(
    { email: memberEmail },
    {
      name: 'Alex Rivera',
      workspaceName: 'Engineering Team',
      email: memberEmail,
      password: memberPasswordHash,
      role: 'member',
    },
    { upsert: true, new: true }
  );

  const existingTasks = await Task.countDocuments({ createdBy: member._id });
  if (existingTasks === 0) {
    const sampleTasks = await Task.insertMany([
      {
        title: 'Prepare Q4 report',
        description: 'Compile Q4 metrics, revenue charts, and executive summary for leadership review.',
        status: 'Doing',
        priority: 'High',
        dueDate: new Date('2026-12-15T00:00:00.000Z'),
        createdBy: member._id,
      },
      {
        title: 'Audit role-based access guards',
        description: 'Verify /api/v1/admin/users returns HTTP 403 for member accounts.',
        status: 'To do',
        priority: 'Urgent',
        dueDate: new Date('2026-12-18T00:00:00.000Z'),
        createdBy: member._id,
      },
      {
        title: 'Configure MongoDB connection',
        description: 'Connect Express backend to MongoDB Atlas or local MongoDB instance.',
        status: 'Done',
        priority: 'Medium',
        dueDate: new Date('2026-12-10T00:00:00.000Z'),
        createdBy: member._id,
      },
    ]);

    await Activity.insertMany(
      sampleTasks.map((t) => ({
        userId: member._id,
        taskId: t._id,
        message: `Created task "${t.title}"`,
      }))
    );
  }

  console.log('Seed completed successfully:');
  console.log(`  Admin:  ${admin.email} / Admin@123`);
  console.log(`  Member: ${member.email} / Member@123`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
