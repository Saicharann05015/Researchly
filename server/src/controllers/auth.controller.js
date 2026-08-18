const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Cookie options
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production', // HTTPS only in prod
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

const signToken = (user) =>
  jwt.sign({ id: user._id, version: user.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '7d' });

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

  const token = signToken(user);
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

  const token = signToken(user);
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

// POST /api/auth/logout-all
const logoutAll = async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user) {
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
  }

  res.clearCookie('token', {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  res.json({ success: true, message: 'Logged out of all devices successfully.' });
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

  // Update password and increment tokenVersion (invalidates other sessions)
  user.passwordHash = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  // Invalidate session (logout)
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  res.json({ success: true, message: 'Password updated successfully. Please log in again.' });
};

const crypto = require('crypto');

// POST /api/auth/forgotpassword
const forgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    const err = new Error('Please provide an email address.');
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findOne({ email });

  // Generic success message to prevent user enumeration
  const genericMessage = 'If an account with that email exists, you will receive a password reset link.';

  if (!user) {
    return res.json({ success: true, message: genericMessage });
  }

  // Get reset token
  const resetToken = user.getResetPasswordToken();

  await user.save({ validateBeforeSave: false });

  // Log reset URL for development purposes only (simulating email send)
  if (process.env.NODE_ENV !== 'production') {
    const resetUrl = `${req.protocol}://${req.get('host').replace('3000', '5173')}/reset-password/${resetToken}`;
    console.log(`\n\n---------------------------------------\n[DEV ONLY] Password Reset URL:\n${resetUrl}\n---------------------------------------\n\n`);
  }

  res.json({ success: true, message: genericMessage });
};

// PUT /api/auth/resetpassword/:resettoken
const resetPassword = async (req, res) => {
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 8) {
    const err = new Error('Password must be at least 8 characters long.');
    err.statusCode = 400;
    throw err;
  }

  // Get hashed token
  const resetPasswordToken = crypto
    .createHash('sha256')
    .update(req.params.resettoken)
    .digest('hex');

  const user = await User.findOne({
    resetPasswordToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    const err = new Error('Invalid or expired reset token.');
    err.statusCode = 400;
    throw err;
  }

  // Set new password and increment tokenVersion
  user.passwordHash = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  // Invalidate session if logged in
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  res.json({ success: true, message: 'Password reset successful. Please log in.' });
};

module.exports = { register, login, getMe, logout, logoutAll, updateProfile, updatePassword, forgotPassword, resetPassword };
