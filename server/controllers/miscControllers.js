const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

// ─────────────────── USER CONTROLLER ─────────────────────────────────────────

exports.getUsers = async (req, res) => {
  try {
    const { role, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role) query.role = role;
    const skip  = (Number(page) - 1) * Number(limit);
    const users = await User.find(query).select('-password').skip(skip).limit(Number(limit)).sort({ createdAt: -1 });
    const total = await User.countDocuments(query);
    res.json({ success: true, users, total });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.updateUser = async (req, res) => {
  try {
    const { password, _id, __v, createdAt, updatedAt, doctorProfile, firebaseUID, patientId, ...rest } = req.body; // never touch password / identity links here
    const user = await User.findByIdAndUpdate(req.params.id, { $set: rest }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role === 'doctor') await require('../utils/doctorSync').ensureDoctorProfile(user);
    res.json({ success: true, user });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.deleteUser = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.updateMyProfile = async (req, res) => {
  try {
    // prevent role/password/identity changes via this self-service route
    const { password, role, isActive, _id, __v, createdAt, updatedAt, doctorProfile, firebaseUID, patientId, email, ...rest } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { $set: rest }, { new: true }).select('-password');
    res.json({ success: true, user });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// ─────────────────── ANALYTICS (admin) ───────────────────────────────────────

exports.getAnalytics = async (req, res) => {
  try {
    const [totalUsers, totalDoctors, totalAppointments, pendingAppointments] = await Promise.all([
      User.countDocuments({ role: 'patient' }),
      Doctor.countDocuments(),
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: 'pending' }),
    ]);

    // Monthly appointments for chart (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyData = await Appointment.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      { $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        count: { $sum: 1 },
      }},
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    res.json({
      success: true,
      analytics: {
        totalUsers,
        totalDoctors,
        totalAppointments,
        pendingAppointments,
        monthlyData,
      },
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
