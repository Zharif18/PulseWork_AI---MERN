const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config/env');

if (!fs.existsSync(config.uploadsDir)) {
  fs.mkdirSync(config.uploadsDir, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg']);

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, config.uploadsDir);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext)
      ? ext
      : file.mimetype === 'image/png'
      ? '.png'
      : '.jpg';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    cb(null, `att-${uniqueSuffix}${safeExt}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const validMime = config.allowedMimeTypes.includes(file.mimetype);
  const validExt = !ext || ALLOWED_EXTENSIONS.has(ext);

  if (!validMime || !validExt) {
    const err = new Error('Unsupported file type. Only PNG and JPG images are allowed.');
    err.statusCode = 400;
    return cb(err);
  }
  return cb(null, true);
}

const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.maxUploadBytes,
  },
});

function uploadAttachmentMiddleware(req, res, next) {
  uploader.single('file')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'File exceeds the 5 MB maximum size limit.' });
      }
      return res.status(400).json({ message: err.message || 'File upload failed' });
    }

    return res.status(err.statusCode || 400).json({
      message: err.message || 'Invalid file upload',
    });
  });
}

module.exports = { uploadAttachmentMiddleware };
