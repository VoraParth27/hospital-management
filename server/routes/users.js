const express = require('express');
const router  = express.Router();
const {
  getUsers, updateUser, deleteUser, updateMyProfile, getAnalytics,
} = require('../controllers/miscControllers');
const { protect, authorize } = require('../middleware/auth');

router.get('/analytics',  protect, authorize('admin'), getAnalytics);
router.get('/',           protect, authorize('admin'), getUsers);
router.put('/me',         protect, updateMyProfile);
router.put('/:id',        protect, authorize('admin'), updateUser);
router.delete('/:id',     protect, authorize('admin'), deleteUser);

module.exports = router;
