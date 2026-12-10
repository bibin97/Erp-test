const express = require('express');
const {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('super_admin'));

router.route('/').get(getDepartments).post(createDepartment);
router.route('/:id').put(updateDepartment).delete(deleteDepartment);

module.exports = router;
