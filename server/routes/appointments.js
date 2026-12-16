// server/routes/appointments.js — with public booking + all appointment routes
const express  = require('express');
const router   = express.Router();
const mongoose = require('mongoose');

function getAppointment() {
  if (mongoose.models.Appointment) return mongoose.models.Appointment;
  const s = new mongoose.Schema({}, { strict:false, timestamps:true });
  return mongoose.model('Appointment', s);
}
function logActivity(data) {
  try {
    const A = mongoose.models.ActivityLog || mongoose.model('ActivityLog', new mongoose.Schema({},{ strict:false, timestamps:true }));
    A.create(data).catch(()=>{});
  } catch {}
}

const genRef = () => 'KRC' + Array.from({length:10},()=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[Math.floor(Math.random()*36)]).join('');

// ── POST /appointments/public — NO AUTH (guest booking from the website) ─────
router.post('/public', async (req, res) => {
  try {
    const Appointment = getAppointment();
    const {
      patientName, phone, email='', department, date,
      preferredTime='morning', reason='', referenceNumber, doctorName='',
    } = req.body;

    if (!patientName || !phone || !department || !date)
      return res.status(400).json({ success:false, message:'Name, phone, department and date required' });

    const appt = await Appointment.create({
      patientName, phone, email, department, doctorName, date: new Date(date),
      preferredTime, reason, referenceNumber: referenceNumber || genRef(),
      status: 'pending', source: 'public-website',
    });

    logActivity({
      userEmail: email || phone,
      userName:  patientName,
      activity:  'Appointment Booked',
      description: `New appointment for ${department} on ${new Date(date).toLocaleDateString('en-IN')}`,
      resource: 'Appointments',
      status:   'success',
    });

    res.status(201).json({ success:true, appointment:appt, referenceNumber:appt.referenceNumber });
  } catch (err) {
    res.status(500).json({ success:false, message:err.message });
  }
});

// ── Middleware for protected routes ───────────────────────────────────────────
const { protect, authorize } = require('../middleware/lightAuth');

// ── GET /appointments/my — the logged-in patient's own appointments ──────────
router.get('/my', protect, async (req, res) => {
  try {
    const User = require('../models/User');
    const me = await User.findById(req.user.id).lean();
    const Appointment = getAppointment();
    const appointments = await Appointment.find({
      $or: [
        { patient: req.user.id },
        ...(me?.email ? [{ email: me.email }] : []),
        ...(me?.phone ? [{ phone: me.phone }] : []),
      ],
    }).sort({ date:-1 }).lean();
    res.json({ success:true, appointments });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── GET /appointments — list (admin/receptionist/doctor only — NOT patients,
//     to avoid leaking every patient's appointment details to any account) ───
router.get('/', protect, authorize('admin','receptionist','doctor'), async (req, res) => {
  try {
    const Appointment = getAppointment();
    const { page=1, limit=20, status, department, date } = req.query;
    const q = {};
    if (status)     q.status     = status;
    if (department) q.department = department;
    if (date)       q.date       = new Date(date);
    const skip = (Number(page)-1) * Number(limit);
    const [appointments, total] = await Promise.all([
      Appointment.find(q).skip(skip).limit(Number(limit)).sort({ createdAt:-1 })
        .populate('patient', 'name email phone')
        .populate('doctor', 'name specialty')
        .lean(),
      Appointment.countDocuments(q),
    ]);
    res.json({ success:true, appointments, total, pages:Math.ceil(total/Number(limit)) });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── GET /appointments/doctor ──────────────────────────────────────────────────
router.get('/doctor', protect, authorize('doctor'), async (req, res) => {
  try {
    const Appointment = getAppointment();
    // Appointment.doctor stores the Doctor PROFILE id, not the login's User id.
    // Matching on req.user.id (as before) never found anything, so the doctor's
    // queue was always empty. Match on the profile id, and on name for guest bookings.
    const profile = await require('../models/Doctor').findOne({ userId: req.user.id }).select('_id name').lean();
    const or = [{ doctor: req.user.id }];
    if (profile) { or.push({ doctor: profile._id }); if (profile.name) or.push({ doctorName: profile.name }); }
    const appointments = await Appointment.find({ $or: or })
      .populate('patient','name email phone profileImage patientId').sort({ date:-1 }).lean();
    res.json({ success:true, appointments });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── PUT /appointments/:id/cancel — a patient cancelling their OWN appointment ─
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const Appointment = getAppointment();
    const appt = await Appointment.findById(req.params.id);
    if (!appt) return res.status(404).json({ success:false, message:'Not found' });

    if (req.user.role === 'patient') {
      const User = require('../models/User');
      const me = await User.findById(req.user.id).lean();
      const isMine =
        String(appt.patient) === String(req.user.id) ||
        (me?.email && appt.email === me.email) ||
        (me?.phone && appt.phone === me.phone);
      if (!isMine) return res.status(403).json({ success:false, message:'Not authorized to cancel this appointment' });
    }

    appt.status = 'cancelled';
    appt.cancellationReason = req.body.reason || '';
    await appt.save();
    res.json({ success:true, appointment:appt });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── PUT /appointments/:id/status — explicit status-change endpoint ───────────
router.put('/:id/status', protect, authorize('admin','receptionist','doctor'), async (req, res) => {
  try {
    const Appointment = getAppointment();
    const appt = await Appointment.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new:true });
    if (!appt) return res.status(404).json({ success:false, message:'Not found' });
    res.json({ success:true, appointment:appt });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── PUT /appointments/:id ─────────────────────────────────────────────────────
router.put('/:id', protect, authorize('admin','receptionist','doctor'), async (req, res) => {
  try {
    const Appointment = getAppointment();
    const appt = await Appointment.findByIdAndUpdate(req.params.id, req.body, { new:true });
    if (!appt) return res.status(404).json({ success:false, message:'Not found' });
    res.json({ success:true, appointment:appt });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── DELETE /appointments/:id ──────────────────────────────────────────────────
router.delete('/:id', protect, authorize('admin','receptionist'), async (req, res) => {
  try {
    const Appointment = getAppointment();
    await Appointment.findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Deleted' });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

module.exports = router;
