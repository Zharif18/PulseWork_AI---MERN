function errorHandler(err, _req, res, _next) {
  if (err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
    return res.status(400).json({ message: firstMsg || 'Validation failed' });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier' });
  }

  if (err.code === 11000) {
    return res.status(400).json({ message: 'An account with this email already exists' });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    message: statusCode === 500 ? 'Internal server error' : err.message,
  });
}

module.exports = { errorHandler };
