const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const RevokedToken = require('../models/RevokedToken');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.pw_token) {
    return req.cookies.pw_token;
  }
  return null;
}

async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const revoked = await RevokedToken.findOne({ token }).lean();
    if (revoked) {
      return res.status(401).json({ message: 'Session has been invalidated. Please log in again.' });
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid session user' });
    }

    req.user = user;
    req.token = token;
    req.tokenPayload = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

module.exports = { authenticate, extractToken };
