const Task = require('../models/Task');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');

const validateTaskDates = (startDate, dueDate) => {
  const start = new Date(startDate);
  const due = new Date(dueDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(due.getTime())) {
    return 'Invalid start date or due date.';
  }
  if (due < start) {
    return 'Due date cannot be earlier than start date.';
  }
  return null;
};

exports.createTask = asyncHandler(async (req, res, next) => {
  const { title, description, assignedTo, priority, status, startDate, dueDate, progress, remarks } = req.body;

  if (!title || !description || !assignedTo || !startDate || !dueDate) {
    return next(new AppError('Title, description, assignee, start date, and due date are required.', 400));
  }

  const dateError = validateTaskDates(startDate, dueDate);
  if (dateError) return next(new AppError(dateError, 400));

  const assignee = await User.findById(assignedTo);
  if (!assignee) {
    return next(new AppError('Assigned user not found.', 404));
  }
  if (assignee.status !== 'active') {
    return next(new AppError('Tasks can only be assigned to active users.', 400));
  }

  const taskStatus = ['Pending', 'In Progress', 'Completed'].includes(status) ? status : 'Pending';
  const taskProgress = taskStatus === 'Completed' ? 100 : Math.min(100, Math.max(0, Number(progress) || 0));

  const task = await Task.create({
    title: title.trim(),
    description: description.trim(),
    assignedTo: assignee._id,
    assignedBy: req.user._id,
    priority: ['Low', 'Medium', 'High', 'Urgent'].includes(priority) ? priority : 'Medium',
    status: taskStatus,
    startDate,
    dueDate,
    progress: taskProgress,
    remarks: remarks ? remarks.trim() : '',
    completedAt: taskStatus === 'Completed' ? new Date() : null,
  });

  await task.populate([
    { path: 'assignedTo', select: 'fullName email employeeId department' },
    { path: 'assignedBy', select: 'fullName email' },
  ]);

  await Promise.all([
    logAudit({
      action: 'TASK_CREATED',
      entityType: 'Task',
      entityId: task._id,
      performedBy: req.user._id,
      details: `Created task "${task.title}" assigned to ${assignee.fullName}`,
    }),
    createNotification({
      recipient: assignee._id,
      title: 'New Task Assigned',
      message: `You have been assigned "${task.title}" (Priority: ${task.priority}).`,
      type: 'task_assigned',
      relatedTask: task._id,
    }),
  ]);

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: { task },
  });
});

exports.getTasks = asyncHandler(async (req, res) => {
  const {
    search = '',
    status = '',
    priority = '',
    assignee = '',
    deadline = '',
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 10,
  } = req.query;

  const query = {};

  if (req.user.role !== 'super_admin') {
    query.assignedTo = req.user._id;
  } else if (assignee) {
    query.assignedTo = assignee;
  }

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { description: regex }, { remarks: regex }];
  }

  if (status) query.status = status;
  if (priority) query.priority = priority;

  if (deadline === 'overdue') {
    query.dueDate = { $lt: new Date() };
    query.status = { $ne: 'Completed' };
  } else if (deadline === 'upcoming') {
    const now = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(now.getDate() + 7);
    query.dueDate = { $gte: now, $lte: nextWeek };
    query.status = { $ne: 'Completed' };
  }

  const allowedSort = ['createdAt', 'dueDate', 'priority', 'status', 'progress', 'title'];
  const sortField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
  const sortDir = sortOrder === 'asc' ? 1 : -1;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [tasks, total] = await Promise.all([
    Task.find(query)
      .populate('assignedTo', 'fullName email employeeId department status')
      .populate('assignedBy', 'fullName email')
      .sort({ [sortField]: sortDir })
      .skip(skip)
      .limit(limitNum),
    Task.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      tasks,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

exports.getTaskById = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id)
    .populate('assignedTo', 'fullName email employeeId department designation')
    .populate('assignedBy', 'fullName email');

  if (!task) {
    return next(new AppError('Task not found.', 404));
  }

  if (
    req.user.role !== 'super_admin' &&
    String(task.assignedTo._id) !== String(req.user._id)
  ) {
    return next(new AppError('You do not have permission to view this task.', 403));
  }

  res.status(200).json({
    success: true,
    data: { task },
  });
});

exports.updateTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    return next(new AppError('Task not found.', 404));
  }

  const { title, description, assignedTo, priority, status, startDate, dueDate, progress, remarks } = req.body;

  const nextStart = startDate || task.startDate;
  const nextDue = dueDate || task.dueDate;
  const dateError = validateTaskDates(nextStart, nextDue);
  if (dateError) return next(new AppError(dateError, 400));

  let reassigned = false;
  if (assignedTo && String(assignedTo) !== String(task.assignedTo)) {
    const newAssignee = await User.findById(assignedTo);
    if (!newAssignee) return next(new AppError('Assigned user not found.', 404));
    if (newAssignee.status !== 'active') {
      return next(new AppError('Tasks can only be assigned to active users.', 400));
    }
    task.assignedTo = newAssignee._id;
    reassigned = true;
  }

  if (title) task.title = title.trim();
  if (description) task.description = description.trim();
  if (priority && ['Low', 'Medium', 'High', 'Urgent'].includes(priority)) task.priority = priority;
  if (startDate) task.startDate = startDate;
  if (dueDate) task.dueDate = dueDate;
  if (remarks !== undefined) task.remarks = String(remarks).trim();

  if (status && ['Pending', 'In Progress', 'Completed'].includes(status)) {
    task.status = status;
    if (status === 'Completed') {
      task.progress = 100;
      task.completedAt = task.completedAt || new Date();
    } else {
      task.completedAt = null;
      if (progress !== undefined) {
        task.progress = Math.min(99, Math.max(0, Number(progress)));
      }
    }
  } else if (progress !== undefined) {
    const numProgress = Math.min(100, Math.max(0, Number(progress)));
    task.progress = numProgress;
    if (numProgress === 100) {
      task.status = 'Completed';
      task.completedAt = new Date();
    }
  }

  await task.save();
  await task.populate([
    { path: 'assignedTo', select: 'fullName email employeeId department' },
    { path: 'assignedBy', select: 'fullName email' },
  ]);

  await logAudit({
    action: reassigned ? 'TASK_REASSIGNED' : 'TASK_UPDATED',
    entityType: 'Task',
    entityId: task._id,
    performedBy: req.user._id,
    details: `${reassigned ? 'Reassigned' : 'Updated'} task "${task.title}"`,
  });

  if (reassigned) {
    await createNotification({
      recipient: task.assignedTo._id,
      title: 'Task Assigned to You',
      message: `Task "${task.title}" has been assigned to you.`,
      type: 'task_reassigned',
      relatedTask: task._id,
    });
  }

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: { task },
  });
});

exports.updateMyTaskProgress = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    return next(new AppError('Task not found.', 404));
  }

  if (String(task.assignedTo) !== String(req.user._id)) {
    return next(new AppError('You can only update your own assigned tasks.', 403));
  }

  const { status, progress, remarks, attachments } = req.body;

  if (task.progress < 100) {
    task.previousProgress = task.progress;
  }

  if (remarks !== undefined) task.remarks = String(remarks).trim();
  if (Array.isArray(attachments)) task.attachments = attachments;

  // Employees cannot directly mark a task Completed without Super Admin approval
  if (status === 'Completed' || Number(progress) === 100) {
    task.status = 'In Progress';
    task.progress = Math.min(99, Number(progress) || task.progress || 50);
    task.reviewStatus = 'Submitted';
    task.submittedAt = new Date();
    task.completedAt = null;
    task.reviewStatus = 'Submitted';
    task.submittedAt = new Date();
  } else {
    if (status && ['Pending', 'In Progress'].includes(status)) {
      task.status = status;
    }
    if (progress !== undefined) {
      task.progress = Math.min(99, Math.max(0, Number(progress)));
      if (task.progress > 0 && task.status === 'Pending') {
        task.status = 'In Progress';
      }
    }
    task.completedAt = null;
    task.reviewStatus = 'Submitted';
    task.submittedAt = new Date();
  }

  await task.save();
  await task.populate([
    { path: 'assignedTo', select: 'fullName email employeeId department' },
    { path: 'assignedBy', select: 'fullName email' },
  ]);

  await Promise.all([
    logAudit({
      action: 'TASK_PROGRESS_UPDATED',
      entityType: 'Task',
      entityId: task._id,
      performedBy: req.user._id,
      details: `${req.user.fullName} updated "${task.title}" to ${task.status} (${task.progress}%)`,
    }),
    createNotification({
      recipient: task.assignedBy._id,
      title: 'Task Progress Updated',
      message: `${req.user.fullName} updated "${task.title}" to ${task.status} (${task.progress}%).`,
      type: 'task_updated',
      relatedTask: task._id,
    }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Task progress updated successfully',
    data: { task },
  });
});

exports.deleteTask = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    return next(new AppError('Task not found.', 404));
  }

  await task.deleteOne();

  await logAudit({
    action: 'TASK_DELETED',
    entityType: 'Task',
    entityId: task._id,
    performedBy: req.user._id,
    details: `Deleted task "${task.title}"`,
  });

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
});

exports.submitTaskForReview = asyncHandler(async (req, res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) return next(new AppError('Task not found.', 404));

  if (
    req.user.role !== 'super_admin' &&
    task.assignedTo.toString() !== req.user._id.toString()
  ) {
    return next(new AppError('You can only submit your own assigned tasks.', 403));
  }

  task.reviewStatus = 'Submitted';
  task.submittedAt = new Date();
  if (req.body.remarks !== undefined) {
    task.remarks = String(req.body.remarks).trim();
  }
  await task.save();

  await task.populate('assignedTo', 'fullName email employeeId department designation status');
  await task.populate('assignedBy', 'fullName email employeeId');
  await task.populate('comments.author', 'fullName role employeeId');

  await Promise.all([
    logAudit({
      action: 'TASK_SUBMITTED',
      entityType: 'Task',
      entityId: task._id,
      performedBy: req.user._id,
      details: `${req.user.fullName} submitted "${task.title}" for review`,
    }),
    createNotification({
      recipient: task.assignedBy._id,
      title: 'Task Submitted for Review',
      message: `${req.user.fullName} submitted "${task.title}" for approval.`,
      type: 'task_updated',
      relatedTask: task._id,
    }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Task submitted for review',
    data: { task },
  });
});

exports.reviewTask = asyncHandler(async (req, res, next) => {
  const { action, feedback = '' } = req.body;
  if (!['approve', 'reject', 'reopen'].includes(action)) {
    return next(new AppError('Invalid review action. Use approve, reject, or reopen.', 400));
  }

  const task = await Task.findById(req.params.id);
  if (!task) return next(new AppError('Task not found.', 404));

  task.reviewFeedback = String(feedback).trim();
  task.reviewedAt = new Date();

  if (action === 'approve') {
    task.reviewStatus = 'Approved';
    task.status = 'Completed';
    task.progress = 100;
    task.completedAt = task.completedAt || new Date();
  } else if (action === 'reject') {
    task.reviewStatus = 'Rejected';
    task.status = 'In Progress';
    task.progress = task.previousProgress < 100 ? task.previousProgress : 50;
    task.completedAt = null;
    task.reviewStatus = 'Submitted';
    task.submittedAt = new Date();
  } else {
    task.reviewStatus = 'Not Submitted';
    task.status = 'Pending';
    task.completedAt = null;
    task.reviewStatus = 'Submitted';
    task.submittedAt = new Date();
  }

  await task.save();
  await task.populate('assignedTo', 'fullName email employeeId department designation status');
  await task.populate('assignedBy', 'fullName email employeeId');
  await task.populate('comments.author', 'fullName role employeeId');

  const actionLabel =
    action === 'approve' ? 'Approved' : action === 'reject' ? 'Rejected' : 'Reopened';

  await Promise.all([
    logAudit({
      action: `TASK_${action.toUpperCase()}`,
      entityType: 'Task',
      entityId: task._id,
      performedBy: req.user._id,
      details: `${actionLabel} task "${task.title}"${feedback ? `: ${feedback}` : ''}`,
    }),
    createNotification({
      recipient: task.assignedTo._id,
      title: `Task ${actionLabel}`,
      message: `Your task "${task.title}" was ${actionLabel.toLowerCase()}${
        feedback ? ` — "${feedback}"` : '.'
      }`,
      type: 'task_updated',
      relatedTask: task._id,
    }),
  ]);

  res.status(200).json({
    success: true,
    message: `Task ${actionLabel.toLowerCase()} successfully`,
    data: { task },
  });
});

exports.addTaskComment = asyncHandler(async (req, res, next) => {
  const { text } = req.body;
  if (!text || !String(text).trim()) {
    return next(new AppError('Comment text is required.', 400));
  }

  const task = await Task.findById(req.params.id);
  if (!task) return next(new AppError('Task not found.', 404));

  if (
    req.user.role !== 'super_admin' &&
    task.assignedTo.toString() !== req.user._id.toString()
  ) {
    return next(new AppError('You do not have permission to comment on this task.', 403));
  }

  task.comments.push({
    author: req.user._id,
    text: String(text).trim(),
  });
  await task.save();

  await task.populate('assignedTo', 'fullName email employeeId department designation status');
  await task.populate('assignedBy', 'fullName email employeeId');
  await task.populate('comments.author', 'fullName role employeeId');

  const recipientId =
    req.user.role === 'super_admin' ? task.assignedTo._id : task.assignedBy._id;

  await createNotification({
    recipient: recipientId,
    title: 'New Task Comment',
    message: `${req.user.fullName} commented on "${task.title}".`,
    type: 'task_updated',
    relatedTask: task._id,
  });

  res.status(201).json({
    success: true,
    message: 'Comment added',
    data: { task },
  });
});
