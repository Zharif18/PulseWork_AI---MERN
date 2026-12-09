const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('../config/env');
const Task = require('../models/Task');
const Activity = require('../models/Activity');

const VALID_STATUSES = ['To do', 'Doing', 'Done'];
const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseDueDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const str = String(value).trim();
  if (!str) return null;

  // Support dd-mm-yyyy as well as ISO yyyy-mm-dd
  const ddmmyyyy = /^(\d{2})-(\d{2})-(\d{4})$/.exec(str);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    const parsed = new Date(`${yyyy}-${mm}-${dd}T00:00:00.000Z`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function deleteFileSafely(filename) {
  if (!filename) return;
  const safeName = path.basename(filename);
  const fullPath = path.join(config.uploadsDir, safeName);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // Ignore cleanup failures for missing files
    }
  }
}

async function recordActivity(userId, message, taskId = null) {
  await Activity.create({ userId, message, taskId });
}

function canAccessTask(task, user) {
  return task.createdBy.toString() === user._id.toString() || user.role === 'admin';
}

async function loadAndAuthorizeTask(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (!canAccessTask(task, req.user)) {
      return res.status(403).json({ message: 'Forbidden: you do not have access to this task' });
    }

    req.task = task;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function listTasks(req, res, next) {
  try {
    const { status, priority, search } = req.query;
    const filter = { createdBy: req.user._id };

    if (status && status !== 'All') {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid status filter' });
      }
      filter.status = status;
    }

    if (priority && priority !== 'All') {
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({ message: 'Invalid priority filter' });
      }
      filter.priority = priority;
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const [tasks, activities] = await Promise.all([
      Task.find(filter).sort({ createdAt: -1 }),
      Activity.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(25),
    ]);

    return res.status(200).json({ tasks, activities });
  } catch (err) {
    return next(err);
  }
}

async function createTask(req, res, next) {
  try {
    const {
      title = '',
      description = '',
      status = 'To do',
      priority = 'Medium',
      dueDate = null,
    } = req.body || {};

    const trimmedTitle = String(title).trim();
    if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
      return res.status(400).json({ message: 'Title must be 3-120 characters' });
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid task status' });
    }
    if (!VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: 'Invalid task priority' });
    }

    const parsedDate = parseDueDate(dueDate);
    if (dueDate && !parsedDate) {
      return res.status(400).json({ message: 'Invalid due date format' });
    }

    const task = await Task.create({
      title: trimmedTitle,
      description: String(description || ''),
      status,
      priority,
      dueDate: parsedDate,
      createdBy: req.user._id,
    });

    await recordActivity(req.user._id, `Created task "${task.title}"`, task._id);

    return res.status(201).json({ task });
  } catch (err) {
    return next(err);
  }
}

async function getTaskById(req, res) {
  return res.status(200).json({ task: req.task });
}

async function updateTask(req, res, next) {
  try {
    const task = req.task;
    const { title, description, status, priority, dueDate } = req.body || {};
    const changes = [];

    if (title !== undefined) {
      const trimmedTitle = String(title).trim();
      if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
        return res.status(400).json({ message: 'Title must be 3-120 characters' });
      }
      if (trimmedTitle !== task.title) {
        changes.push(`Renamed task to "${trimmedTitle}"`);
        task.title = trimmedTitle;
      }
    }

    if (description !== undefined) {
      task.description = String(description);
    }

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid task status' });
      }
      if (status !== task.status) {
        changes.push(`Moved "${task.title}" from ${task.status} to ${status}`);
        task.status = status;
      }
    }

    if (priority !== undefined) {
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({ message: 'Invalid task priority' });
      }
      if (priority !== task.priority) {
        changes.push(`Set "${task.title}" priority to ${priority}`);
        task.priority = priority;
      }
    }

    if (dueDate !== undefined) {
      const parsedDate = parseDueDate(dueDate);
      if (dueDate && !parsedDate) {
        return res.status(400).json({ message: 'Invalid due date format' });
      }
      task.dueDate = parsedDate;
    }

    await task.save();

    if (changes.length > 0) {
      await recordActivity(task.createdBy, changes.join('; '), task._id);
    }

    return res.status(200).json({ task });
  } catch (err) {
    return next(err);
  }
}

async function deleteTask(req, res, next) {
  try {
    const task = req.task;
    for (const att of task.attachments) {
      deleteFileSafely(att.filename);
    }

    const title = task.title;
    const ownerId = task.createdBy;
    await task.deleteOne();

    await recordActivity(ownerId, `Deleted task "${title}"`);

    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (err) {
    return next(err);
  }
}

async function uploadAttachment(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please attach a PNG or JPG file' });
    }

    const task = req.task;
    const attachment = {
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
      url: `/uploads/${req.file.filename}`,
    };

    task.attachments.push(attachment);
    await task.save();

    await recordActivity(
      task.createdBy,
      `Uploaded "${req.file.originalname}" to "${task.title}"`,
      task._id
    );

    return res.status(201).json({ task });
  } catch (err) {
    if (req.file) {
      deleteFileSafely(req.file.filename);
    }
    return next(err);
  }
}

async function deleteAttachment(req, res, next) {
  try {
    const task = req.task;
    const { attachmentId } = req.params;

    const attachment = task.attachments.id(attachmentId);
    if (!attachment) {
      return res.status(404).json({ message: 'Attachment not found' });
    }

    const removedName = attachment.originalName;
    deleteFileSafely(attachment.filename);
    attachment.deleteOne();
    await task.save();

    await recordActivity(
      task.createdBy,
      `Removed "${removedName}" from "${task.title}"`,
      task._id
    );

    return res.status(200).json({ task });
  } catch (err) {
    return next(err);
  }
}

function buildFallbackSummary(task) {
  const due = task.dueDate
    ? new Date(task.dueDate).toISOString().slice(0, 10)
    : 'No due date set';
  const desc = task.description?.trim()
    ? task.description.trim()
    : 'No detailed scope provided yet.';
  const files =
    task.attachments.length > 0
      ? task.attachments.map((a) => a.originalName).join(', ')
      : 'None';

  return [
    `Task: ${task.title}`,
    `Status: ${task.status} | Priority: ${task.priority} | Due: ${due}`,
    `Scope: ${desc}`,
    `Attachments (${task.attachments.length}): ${files}`,
  ].join('\n');
}

async function generateWithGemini(promptText) {
  if (!config.geminiApiKey) return null;
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: promptText,
    });
    return response?.text?.trim() || null;
  } catch {
    return null;
  }
}

async function summarizeTask(req, res, next) {
  try {
    const task = req.task;
    const attachmentNames = task.attachments.map((a) => a.originalName).join(', ') || 'None';
    const prompt = [
      'Summarize this project task concisely in 3-4 bullet points or sentences for a team dashboard:',
      `Title: ${task.title}`,
      `Status: ${task.status}`,
      `Priority: ${task.priority}`,
      `Due Date: ${task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : 'None'}`,
      `Description: ${task.description || 'None'}`,
      `Attachments: ${attachmentNames}`,
    ].join('\n');

    const aiText = await generateWithGemini(prompt);
    const summary = aiText || buildFallbackSummary(task);

    task.aiSummary = summary;
    await task.save();

    return res.status(200).json({ summary, task });
  } catch (err) {
    return next(err);
  }
}

async function askTaskDocuments(req, res, next) {
  try {
    const task = req.task;
    const question = String(req.body?.question || '').trim();
    if (!question) {
      return res.status(400).json({ message: 'Question is required' });
    }

    const sources = task.attachments.map((a) => a.originalName);
    const prompt = [
      'Answer the user question based on the task context and attached document names. Be concise.',
      `Task Title: ${task.title}`,
      `Status: ${task.status} | Priority: ${task.priority}`,
      `Due Date: ${task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : 'None'}`,
      `Description: ${task.description || 'None'}`,
      `Attached Files: ${sources.join(', ') || 'None'}`,
      `Question: ${question}`,
    ].join('\n');

    const aiAnswer = await generateWithGemini(prompt);
    const answer =
      aiAnswer ||
      `Based on "${task.title}" (${task.status}, ${task.priority} priority): ${
        task.description?.trim() || 'No description is currently recorded.'
      }${
        sources.length > 0
          ? ` Referenced attachments: ${sources.join(', ')}.`
          : ' No files are currently attached to this task.'
      }`;

    return res.status(200).json({ answer, sources });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  loadAndAuthorizeTask,
  listTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask,
  uploadAttachment,
  deleteAttachment,
  summarizeTask,
  askTaskDocuments,
};
