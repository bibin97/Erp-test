const express = require('express');
const {
  getAdminDashboard,
  getUserDashboard,
  getAuditLogs,
} = require('../controllers/dashboardController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/admin', authorizeRoles('super_admin'), getAdminDashboard);
router.get('/user', getUserDashboard);
router.get('/audit-logs', authorizeRoles('super_admin'), getAuditLogs);

module.exports = router;
