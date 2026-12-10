const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.get('/setup-status', authController.getSetupStatus);
router.post('/setup-super-admin', loginLimiter, authController.setupSuperAdmin);
router.post('/login', loginLimiter, authController.login);
router.get('/me', protect, authController.getMe);
router.patch('/profile', protect, authController.updateProfile);
router.patch('/change-password', protect, authController.changePassword);
router.post('/logout', protect, authController.logout);

module.exports = router;
