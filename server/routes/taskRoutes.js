const express = require('express');
const { authenticate } = require('../middleware/auth');
const { uploadAttachmentMiddleware } = require('../middleware/upload');
const {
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
} = require('../controllers/taskController');

const router = express.Router();

router.use(authenticate);

router.get('/', listTasks);
router.post('/', createTask);

router.get('/:id', loadAndAuthorizeTask, getTaskById);
router.patch('/:id', loadAndAuthorizeTask, updateTask);
router.delete('/:id', loadAndAuthorizeTask, deleteTask);

router.post(
  '/:id/attachments',
  loadAndAuthorizeTask,
  uploadAttachmentMiddleware,
  uploadAttachment
);
router.delete('/:id/attachments/:attachmentId', loadAndAuthorizeTask, deleteAttachment);

router.post('/:id/summarize', loadAndAuthorizeTask, summarizeTask);
router.post('/:id/ask', loadAndAuthorizeTask, askTaskDocuments);

module.exports = router;
