const express = require('express');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { getUsers, updateUserRole } = require('../controllers/adminController');

const router = express.Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/users', getUsers);
router.patch('/users/:id/role', updateUserRole);

module.exports = router;
