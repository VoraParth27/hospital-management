const express = require('express');
const router  = express.Router();
const {
  register,
  login,
  firebaseAuth,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
  sendOtp,
  verifyOtp,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register',        register);
router.post('/login',           login);
router.post('/firebase',        firebaseAuth);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password',  resetPassword);
router.post('/send-otp',        sendOtp);
router.post('/verify-otp',      verifyOtp);
router.get('/me',               protect, getMe);
router.put('/change-password',  protect, changePassword);

module.exports = router;