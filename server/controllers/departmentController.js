const Department = require('../models/Department');
const User = require('../models/User');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit } = require('../services/auditService');

exports.getDepartments = asyncHandler(async (req, res) => {
  const { search = '', status = '' } = req.query;
  const query = {};

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { code: regex }, { description: regex }];
  }

  if (status && ['active', 'inactive'].includes(status)) {
    query.status = status;
  }

  const departments = await Department.find(query)
    .populate('head', 'fullName employeeId email')
    .sort({ createdAt: -1 });

  const enriched = await Promise.all(
    departments.map(async (dept) => {
      const users = await User.find({
        role: 'user',
        department: new RegExp(`^${dept.name}$`, 'i'),
      }).select('_id');
      const userIds = users.map((u) => u._id);
      const [totalTasks, completedTasks] = await Promise.all([
        userIds.length > 0 ? Task.countDocuments({ assignedTo: { $in: userIds } }) : 0,
        userIds.length > 0
          ? Task.countDocuments({ assignedTo: { $in: userIds }, status: 'Completed' })
          : 0,
      ]);
      return {
        ...dept.toObject(),
        employeeCount: users.length,
        totalTasks,
        completedTasks,
      };
    })
  );

  res.status(200).json({
    success: true,
    data: { departments: enriched },
  });
});

exports.createDepartment = asyncHandler(async (req, res, next) => {
  const { name, code, description = '', head = null, status = 'active' } = req.body;

  if (!name || !code) {
    return next(new AppError('Department name and code are required.', 400));
  }

  const existing = await Department.findOne({
    $or: [
      { name: new RegExp(`^${name.trim()}$`, 'i') },
      { code: code.trim().toUpperCase() },
    ],
  });
  if (existing) {
    return next(new AppError('Department name or code already exists.', 409));
  }

  const department = await Department.create({
    name: name.trim(),
    code: code.trim().toUpperCase(),
    description: description.trim(),
    head: head || null,
    status: ['active', 'inactive'].includes(status) ? status : 'active',
  });

  await department.populate('head', 'fullName employeeId email');

  await logAudit({
    action: 'DEPARTMENT_CREATED',
    entityType: 'System',
    entityId: department._id,
    performedBy: req.user._id,
    details: `Created department ${department.name} (${department.code})`,
  });

  res.status(201).json({
    success: true,
    message: 'Department created successfully',
    data: { department: { ...department.toObject(), employeeCount: 0, totalTasks: 0, completedTasks: 0 } },
  });
});

exports.updateDepartment = asyncHandler(async (req, res, next) => {
  const department = await Department.findById(req.params.id);
  if (!department) {
    return next(new AppError('Department not found.', 404));
  }

  const { name, code, description, head, status } = req.body;

  if (name && name.trim().toLowerCase() !== department.name.toLowerCase()) {
    const dup = await Department.findOne({ name: new RegExp(`^${name.trim()}$`, 'i') });
    if (dup) return next(new AppError('Department name already exists.', 409));
    department.name = name.trim();
  }

  if (code && code.trim().toUpperCase() !== department.code) {
    const dup = await Department.findOne({ code: code.trim().toUpperCase() });
    if (dup) return next(new AppError('Department code already exists.', 409));
    department.code = code.trim().toUpperCase();
  }

  if (description !== undefined) department.description = description.trim();
  if (head !== undefined) department.head = head || null;
  if (status && ['active', 'inactive'].includes(status)) department.status = status;

  await department.save();
  await department.populate('head', 'fullName employeeId email');

  await logAudit({
    action: 'DEPARTMENT_UPDATED',
    entityType: 'System',
    entityId: department._id,
    performedBy: req.user._id,
    details: `Updated department ${department.name} (${department.code})`,
  });

  res.status(200).json({
    success: true,
    message: 'Department updated successfully',
    data: { department },
  });
});

exports.deleteDepartment = asyncHandler(async (req, res, next) => {
  const department = await Department.findById(req.params.id);
  if (!department) {
    return next(new AppError('Department not found.', 404));
  }

  const assignedCount = await User.countDocuments({
    role: 'user',
    department: new RegExp(`^${department.name}$`, 'i'),
  });

  if (assignedCount > 0) {
    return next(
      new AppError(
        `Cannot delete "${department.name}" because ${assignedCount} employee(s) are assigned to it. Reassign them first.`,
        400
      )
    );
  }

  await department.deleteOne();

  await logAudit({
    action: 'DEPARTMENT_DELETED',
    entityType: 'System',
    entityId: department._id,
    performedBy: req.user._id,
    details: `Deleted department ${department.name} (${department.code})`,
  });

  res.status(200).json({
    success: true,
    message: 'Department deleted successfully',
  });
});
