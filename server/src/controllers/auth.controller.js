const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Cookie options
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production', // HTTPS only in prod
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    const err = new Error('Name, email, and password are required.');
    err.statusCode = 400;
    throw err;
  }

  if (password.length < 8) {
    const err = new Error('Password must be at least 8 characters.');
    err.statusCode = 400;
    throw err;
  }

  // passwordHash field triggers bcrypt hashing in the pre-save hook
  const user = await User.create({ name, email, passwordHash: password });

  const token = signToken(user._id);
  res.cookie('token', token, cookieOptions);

  res.status(201).json({
    success: true,
    user,
  });
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    const err = new Error('Email and password are required.');
    err.statusCode = 400;
    throw err;
  }

  // Need passwordHash to compare — select it explicitly (excluded by default via toJSON)
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  const token = signToken(user._id);
  res.cookie('token', token, cookieOptions);

  res.json({
    success: true,
    user,
  });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// POST /api/auth/logout
const logout = async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  res.json({ success: true, message: 'Logged out successfully.' });
};

// PUT /api/auth/profile
const updateProfile = async (req, res) => {
  const { name } = req.body;
  if (!name) {
    const err = new Error('Name is required.');
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findById(req.user._id);
  user.name = name;
  await user.save();

  res.json({ success: true, user });
};

// PUT /api/auth/password
const updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    const err = new Error('Both current and new passwords are required.');
    err.statusCode = 400;
    throw err;
  }

  if (newPassword.length < 8) {
    const err = new Error('New password must be at least 8 characters long.');
    err.statusCode = 400;
    throw err;
  }

  // Fetch user with password hash
  const user = await User.findById(req.user._id).select('+passwordHash');
  
  if (!(await user.comparePassword(currentPassword))) {
    const err = new Error('Current password is incorrect.');
    err.statusCode = 401;
    throw err;
  }

  // Update password and save (pre-save hook will hash it)
  user.passwordHash = newPassword;
  await user.save();

  // Invalidate session (logout)
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  res.json({ success: true, message: 'Password updated successfully. Please log in again.' });
};

module.exports = { register, login, getMe, logout, updateProfile, updatePassword };
