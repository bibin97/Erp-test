const express = require('express');
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateMyTaskProgress,
  deleteTask,
  submitTaskForReview,
  reviewTask,
  addTaskComment,
} = require('../controllers/taskController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getTasks)
  .post(authorizeRoles('super_admin'), createTask);

router
  .route('/:id')
  .get(getTaskById)
  .put(authorizeRoles('super_admin'), updateTask)
  .delete(authorizeRoles('super_admin'), deleteTask);

router.patch('/:id/progress', updateMyTaskProgress);
router.post('/:id/submit', submitTaskForReview);
router.patch('/:id/review', authorizeRoles('super_admin'), reviewTask);
router.post('/:id/comments', addTaskComment);

module.exports = router;
