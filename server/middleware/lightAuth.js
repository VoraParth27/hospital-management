// server/middleware/lightAuth.js
//
// A shared, lightweight protect/authorize pair used by the route files that
// previously each defined their own identical copy inline. Consolidating
// them here fixes a real gap: the old inline versions only verified the
// JWT's signature and trusted whatever role/id it carried — they never
// re-checked the account against the database. That meant deactivating a
// user (or a doctor, receptionist, etc.) had no effect on an already-issued
// token: it kept working normally for up to 7 days until it expired on its
// own, even though the account was supposed to be locked out immediately.
//
// This version does one lightweight DB read per request (just the
// `isActive` and `role` fields) so a deactivation takes effect on the very
// next request, not eventually.
const jwt      = require('jsonwebtoken');
const mongoose = require('mongoose');

function getUserModel() {
  // Require lazily so this file has no import-order dependency on
  // models/User.js having been required first.
  return mongoose.models.User || require('../models/User');
}

async function protect(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ success:false, message:'No token' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'krushnamcare_secret');
    if (decoded.purpose) return res.status(401).json({ success:false, message:'Invalid token' });
    const account = await getUserModel().findById(decoded.id).select('isActive role').lean();

    if (!account) return res.status(401).json({ success:false, message:'User not found' });
    if (!account.isActive) return res.status(403).json({ success:false, message:'Account has been deactivated' });

    // Keep the same shape every route already expects ({ id, role }) —
    // trust the role from the fresh DB read, not the (possibly stale)
    // value baked into the token.
    req.user = { id: decoded.id, role: account.role };
    next();
  } catch {
    res.status(401).json({ success:false, message:'Invalid token' });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ success:false, message:'Not authorized for this resource' });
    }
    next();
  };
}

module.exports = { protect, authorize };
