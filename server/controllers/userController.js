const User = require('../models/User');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit } = require('../services/auditService');

exports.createUser = asyncHandler(async (req, res, next) => {
  const {
    fullName,
    employeeId,
    email,
    password,
    phone,
    department,
    designation,
    role,
    status,
  } = req.body;

  if (!fullName || !employeeId || !email || !password || !department || !designation) {
    return next(new AppError('Please provide all required user fields.', 400));
  }

  const normalizedEmail = email.toLowerCase().trim();
  const normalizedEmpId = employeeId.toUpperCase().trim();

  const existingUser = await User.findOne({
    $or: [{ email: normalizedEmail }, { employeeId: normalizedEmpId }],
  });

  if (existingUser) {
    const field = existingUser.email === normalizedEmail ? 'Email' : 'Employee ID';
    return next(new AppError(`${field} is already in use.`, 409));
  }

  const safeRole = role === 'super_admin' ? 'super_admin' : 'user';
  const safeStatus = status === 'inactive' ? 'inactive' : 'active';

  const user = await User.create({
    fullName: fullName.trim(),
    employeeId: normalizedEmpId,
    email: normalizedEmail,
    password,
    phone: phone ? String(phone).trim() : '',
    department: department.trim(),
    designation: designation.trim(),
    role: safeRole,
    status: safeStatus,
  });

  await logAudit({
    action: 'USER_CREATED',
    entityType: 'User',
    entityId: user._id,
    performedBy: req.user._id,
    details: `Created user ${user.fullName} (${user.employeeId})`,
  });

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: { user },
  });
});

exports.getUsers = asyncHandler(async (req, res) => {
  const {
    search = '',
    status = '',
    department = '',
    role = '',
    page = 1,
    limit = 10,
  } = req.query;

  const query = { role: 'user' };

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { fullName: regex },
      { email: regex },
      { employeeId: regex },
      { designation: regex },
    ];
  }

  if (status) query.status = status;
  if (department) query.department = new RegExp(`^${department.trim()}$`, 'i');
  if (role) query.role = role;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [users, total, departments] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(query),
    User.distinct('department'),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users,
      departments: departments.filter(Boolean).sort(),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

exports.getUserById = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  const taskStats = await Task.aggregate([
    { $match: { assignedTo: user._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  res.status(200).json({
    success: true,
    data: { user, taskStats },
  });
});

exports.updateUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  const { fullName, employeeId, email, phone, department, designation, role, status } = req.body;

  if (user.isInitialSuperAdmin && status === 'inactive') {
    return next(new AppError('Initial Super Admin cannot be deactivated.', 403));
  }

  if (user.isInitialSuperAdmin && role && role !== 'super_admin') {
    return next(new AppError('Initial Super Admin role cannot be downgraded.', 403));
  }

  if (email && email.toLowerCase().trim() !== user.email) {
    const exists = await User.findOne({ email: email.toLowerCase().trim(), _id: { $ne: user._id } });
    if (exists) return next(new AppError('Email is already in use.', 409));
    user.email = email.toLowerCase().trim();
  }

  if (employeeId && employeeId.toUpperCase().trim() !== user.employeeId) {
    const exists = await User.findOne({ employeeId: employeeId.toUpperCase().trim(), _id: { $ne: user._id } });
    if (exists) return next(new AppError('Employee ID is already in use.', 409));
    user.employeeId = employeeId.toUpperCase().trim();
  }

  if (fullName) user.fullName = fullName.trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (department) user.department = department.trim();
  if (designation) user.designation = designation.trim();
  if (role && ['super_admin', 'user'].includes(role)) user.role = role;
  if (status && ['active', 'inactive'].includes(status)) user.status = status;

  await user.save();

  await logAudit({
    action: 'USER_UPDATED',
    entityType: 'User',
    entityId: user._id,
    performedBy: req.user._id,
    details: `Updated user ${user.fullName} (${user.employeeId})`,
  });

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: { user },
  });
});

exports.toggleUserStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  if (user.isInitialSuperAdmin) {
    return next(new AppError('Initial Super Admin cannot be deactivated.', 403));
  }

  if (String(user._id) === String(req.user._id)) {
    return next(new AppError('You cannot deactivate your own account.', 400));
  }

  user.status = user.status === 'active' ? 'inactive' : 'active';
  await user.save();

  await logAudit({
    action: user.status === 'active' ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    entityType: 'User',
    entityId: user._id,
    performedBy: req.user._id,
    details: `${user.fullName} marked as ${user.status}`,
  });

  res.status(200).json({
    success: true,
    message: `User ${user.status === 'active' ? 'activated' : 'deactivated'} successfully`,
    data: { user },
  });
});

exports.resetUserPassword = asyncHandler(async (req, res, next) => {
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) {
    return next(new AppError('New password must be at least 8 characters.', 400));
  }

  const user = await User.findById(req.params.id).select('+password');
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  user.password = newPassword;
  await user.save();

  await logAudit({
    action: 'USER_PASSWORD_RESET',
    entityType: 'User',
    entityId: user._id,
    performedBy: req.user._id,
    details: `Reset password for ${user.email}`,
  });

  res.status(200).json({
    success: true,
    message: 'User password reset successfully',
  });
});

exports.deleteUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  if (user.isInitialSuperAdmin) {
    return next(new AppError('Initial Super Admin cannot be deleted.', 403));
  }

  if (String(user._id) === String(req.user._id)) {
    return next(new AppError('You cannot delete your own account.', 400));
  }

  // Safely reassign any tasks assigned to this user to the performing Super Admin
  // so no orphaned task assignments remain.
  const reassigned = await Task.updateMany(
    { assignedTo: user._id },
    {
      $set: {
        assignedTo: req.user._id,
      },
    }
  );

  await user.deleteOne();

  await logAudit({
    action: 'USER_DELETED',
    entityType: 'User',
    entityId: user._id,
    performedBy: req.user._id,
    details: `Deleted user ${user.fullName} (${user.email}). Reassigned ${reassigned.modifiedCount} task(s) to ${req.user.email}.`,
  });

  res.status(200).json({
    success: true,
    message: `User deleted successfully. ${reassigned.modifiedCount} associated task(s) safely reassigned.`,
  });
});
