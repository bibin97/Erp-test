const User = require('../models/User');
const Task = require('../models/Task');
const AuditLog = require('../models/AuditLog');
const asyncHandler = require('../utils/asyncHandler');

exports.getAdminDashboard = asyncHandler(async (req, res) => {
  const now = new Date();

  const [
    totalUsers,
    activeUsers,
    inactiveUsers,
    totalTasks,
    pendingTasks,
    inProgressTasks,
    completedTasks,
    overdueTasks,
    recentActivities,
    departmentStats,
    employeePerformance,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'user', status: 'active' }),
    User.countDocuments({ role: 'user', status: 'inactive' }),
    Task.countDocuments(),
    Task.countDocuments({ status: 'Pending' }),
    Task.countDocuments({ status: 'In Progress' }),
    Task.countDocuments({ status: 'Completed' }),
    Task.countDocuments({ status: { $ne: 'Completed' }, dueDate: { $lt: now } }),
    AuditLog.find()
      .populate('performedBy', 'fullName email role')
      .sort({ createdAt: -1 })
      .limit(10),
    User.aggregate([
      { $match: { role: 'user' } },
      {
        $lookup: {
          from: 'tasks',
          localField: '_id',
          foreignField: 'assignedTo',
          as: 'tasks',
        },
      },
      {
        $group: {
          _id: '$department',
          employeeCount: { $sum: 1 },
          totalTasks: { $sum: { $size: '$tasks' } },
          completedTasks: {
            $sum: {
              $size: {
                $filter: {
                  input: '$tasks',
                  as: 't',
                  cond: { $eq: ['$$t.status', 'Completed'] },
                },
              },
            },
          },
        },
      },
      { $sort: { totalTasks: -1 } },
    ]),
    User.aggregate([
      { $match: { role: 'user', status: 'active' } },
      {
        $lookup: {
          from: 'tasks',
          localField: '_id',
          foreignField: 'assignedTo',
          as: 'tasks',
        },
      },
      {
        $project: {
          fullName: 1,
          employeeId: 1,
          department: 1,
          totalTasks: { $size: '$tasks' },
          completedTasks: {
            $size: {
              $filter: {
                input: '$tasks',
                as: 't',
                cond: { $eq: ['$$t.status', 'Completed'] },
              },
            },
          },
          overdueTasks: {
            $size: {
              $filter: {
                input: '$tasks',
                as: 't',
                cond: {
                  $and: [
                    { $ne: ['$$t.status', 'Completed'] },
                    { $lt: ['$$t.dueDate', now] },
                  ],
                },
              },
            },
          },
        },
      },
      { $sort: { completedTasks: -1, totalTasks: -1 } },
      { $limit: 10 },
    ]),
  ]);

  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const statusDistribution = [
    { name: 'Pending', value: pendingTasks, color: '#F59E0B' },
    { name: 'In Progress', value: inProgressTasks, color: '#0284C7' },
    { name: 'Completed', value: completedTasks, color: '#059669' },
    { name: 'Overdue', value: overdueTasks, color: '#DC2626' },
  ];

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        totalTasks,
        pendingTasks,
        inProgressTasks,
        completedTasks,
        overdueTasks,
        completionPercentage,
      },
      statusDistribution,
      recentActivities,
      departmentStats,
      employeePerformance,
    },
  });
});

exports.getUserDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const nextWeek = new Date();
  nextWeek.setDate(now.getDate() + 7);
  const userId = req.user._id;

  const [
    totalTasks,
    pendingTasks,
    inProgressTasks,
    completedTasks,
    overdueTasks,
    upcomingTasks,
  ] = await Promise.all([
    Task.countDocuments({ assignedTo: userId }),
    Task.countDocuments({ assignedTo: userId, status: 'Pending' }),
    Task.countDocuments({ assignedTo: userId, status: 'In Progress' }),
    Task.countDocuments({ assignedTo: userId, status: 'Completed' }),
    Task.countDocuments({ assignedTo: userId, status: { $ne: 'Completed' }, dueDate: { $lt: now } }),
    Task.find({
      assignedTo: userId,
      status: { $ne: 'Completed' },
      dueDate: { $gte: now, $lte: nextWeek },
    })
      .sort({ dueDate: 1 })
      .limit(5)
      .populate('assignedBy', 'fullName'),
  ]);

  const completionPercentage =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalTasks,
        pendingTasks,
        inProgressTasks,
        completedTasks,
        overdueTasks,
        completionPercentage,
      },
      upcomingTasks,
    },
  });
});

exports.getAuditLogs = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [logs, total] = await Promise.all([
    AuditLog.find()
      .populate('performedBy', 'fullName email role employeeId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    AuditLog.countDocuments(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      logs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});
