const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  // Read token from httpOnly cookie
  const token = req.cookies?.token;

  if (!token) {
    const err = new Error('Not authenticated. Please log in.');
    err.statusCode = 401;
    return next(err);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Attach user (without passwordHash) to request
    const user = await User.findById(decoded.id).select('-passwordHash');

    if (!user) {
      const err = new Error('User no longer exists.');
      err.statusCode = 401;
      return next(err);
    }

    // Verify token version (global logout check)
    if (decoded.version !== user.tokenVersion) {
      const err = new Error('Session expired. Please log in again.');
      err.statusCode = 401;
      return next(err);
    }

    req.user = user;
    next();
  } catch (error) {
    const err = new Error('Invalid or expired token. Please log in again.');
    err.statusCode = 401;
    next(err);
  }
};

module.exports = { protect };
