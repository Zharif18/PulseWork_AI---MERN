const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = config.clientOrigin
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length <= 1 ? allowedOrigins[0] || true : allowedOrigins,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use('/uploads', express.static(config.uploadsDir));

app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'PulseWorks AI API' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const clientDistDir = path.resolve(__dirname, '..', 'client', 'dist');
const clientIndexPath = path.join(clientDistDir, 'index.html');
if (fs.existsSync(clientIndexPath)) {
  app.use(express.static(clientDistDir));
  app.get('*', (_req, res) => {
    res.sendFile(clientIndexPath);
  });
} else {
  app.use((_req, res) => {
    res.status(404).json({ message: 'Route not found' });
  });
}

app.use(errorHandler);

async function startServer() {
  await connectDB();
  return app.listen(config.port, () => {
    console.log(`PulseWorks AI server running on http://localhost:${config.port}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
