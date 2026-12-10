const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit } = require('../services/auditService');

const signToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
};

exports.login = asyncHandler(async (req, res, next) => {
  const { email, password, portal } = req.body;

  if (!email || !password) {
    return next(new AppError('Please provide both email and password.', 400));
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (portal === 'admin' && user.role !== 'super_admin') {
    return next(
      new AppError('Only Super Admin accounts can sign in on the Admin Login page.', 403)
    );
  }

  if (portal === 'user' && user.role !== 'user') {
    return next(
      new AppError('Super Admin accounts must sign in on the Admin Login page.', 403)
    );
  }

  if (user.status !== 'active') {
    return next(
      new AppError('Your account is inactive. Please contact the Super Admin.', 403)
    );
  }

  const token = signToken(user);

  await logAudit({
    action: 'USER_LOGIN',
    entityType: 'Auth',
    entityId: user._id,
    performedBy: user._id,
    details: `${user.fullName} (${user.role}) logged in`,
  });

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user,
  });
});

exports.updateProfile = asyncHandler(async (req, res, next) => {
  const allowedFields = ['fullName', 'phone'];
  const updates = {};

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
    }
  });

  if (updates.fullName !== undefined && updates.fullName.length < 2) {
    return next(new AppError('Full name must be at least 2 characters.', 400));
  }

  const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  await logAudit({
    action: 'PROFILE_UPDATED',
    entityType: 'User',
    entityId: req.user._id,
    performedBy: req.user._id,
    details: `${updatedUser.fullName} updated their profile`,
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: updatedUser,
  });
});

exports.changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(new AppError('Please provide current password and new password.', 400));
  }

  if (newPassword.length < 8) {
    return next(new AppError('New password must be at least 8 characters long.', 400));
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  user.password = newPassword;
  await user.save();

  const token = signToken(user);

  await logAudit({
    action: 'PASSWORD_CHANGED',
    entityType: 'Auth',
    entityId: user._id,
    performedBy: user._id,
    details: `${user.fullName} changed their password`,
  });

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
    data: { token },
  });
});

exports.logout = asyncHandler(async (req, res) => {
  await logAudit({
    action: 'USER_LOGOUT',
    entityType: 'Auth',
    entityId: req.user._id,
    performedBy: req.user._id,
    details: `${req.user.fullName} logged out`,
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

exports.getSetupStatus = asyncHandler(async (req, res) => {
  const adminCount = await User.countDocuments({ role: 'super_admin' });
  res.status(200).json({
    success: true,
    data: { needsSetup: adminCount === 0 },
  });
});

exports.setupSuperAdmin = asyncHandler(async (req, res, next) => {
  const adminCount = await User.countDocuments({ role: 'super_admin' });
  if (adminCount > 0) {
    return next(
      new AppError('Super Admin already exists. Public registration is disabled.', 403)
    );
  }

  const { fullName, email, password, employeeId, phone, department, designation } = req.body;
  if (!fullName || !email || !password) {
    return next(new AppError('Full name, email, and password are required.', 400));
  }
  if (password.length < 8) {
    return next(new AppError('Password must be at least 8 characters long.', 400));
  }

  const superAdmin = await User.create({
    fullName: fullName.trim(),
    email: email.toLowerCase().trim(),
    password,
    employeeId: (employeeId || 'EMP-0001').toUpperCase().trim(),
    phone: phone ? phone.trim() : '',
    department: (department || 'Administration').trim(),
    designation: (designation || 'Super Administrator').trim(),
    role: 'super_admin',
    status: 'active',
    isInitialSuperAdmin: true,
  });

  const token = signToken(superAdmin);

  await logAudit({
    action: 'SUPER_ADMIN_SETUP',
    entityType: 'Auth',
    entityId: superAdmin._id,
    performedBy: superAdmin._id,
    details: `Initial Super Admin ${superAdmin.fullName} registered via first-time setup`,
  });

  res.status(201).json({
    success: true,
    message: 'Initial Super Admin created successfully',
    data: {
      token,
      user: superAdmin.toJSON(),
    },
  });
});
