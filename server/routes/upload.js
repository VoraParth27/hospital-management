const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');

// This endpoint just validates auth; actual upload happens client-side via Firebase SDK
// The client uploads directly to Firebase Storage and sends back the download URL
router.post('/verify', protect, (req, res) => {
  res.json({ success: true, message: 'Upload authorized', userId: req.user._id });
});

module.exports = router;
