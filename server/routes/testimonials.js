// server/routes/testimonials.js
const express  = require('express');
const router   = express.Router();
const mongoose = require('mongoose');
const jwt      = require('jsonwebtoken');

function getTestimonial() {
  if (mongoose.models.Testimonial) return mongoose.models.Testimonial;
  const schema = new mongoose.Schema({
    name:      { type:String, required:true },
    role:      { type:String, default:'Patient' },
    rating:    { type:Number, default:5, min:1, max:5 },
    comment:   { type:String, required:true }, // the review text (public field name)
    isApproved:{ type:Boolean, default:true },
  }, { strict:false, timestamps:true });
  return mongoose.model('Testimonial', schema);
}

function normalize(t) {
  return { ...t, comment: t.comment || t.review || t.message || '' };
}

const { protect, authorize } = require('../middleware/lightAuth');

// ── GET /testimonials — public, approved only ─────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const Testimonial = getTestimonial();
    const testimonials = await Testimonial.find({ isApproved: { $ne: false } }).sort({ createdAt: -1 }).lean();
    res.json({ success:true, testimonials: testimonials.map(normalize) });
  } catch (err) { res.status(500).json({ success:false, message: err.message }); }
});

// ── GET /testimonials/all — admin moderation view (everything, incl. unapproved) ─
router.get('/all', protect, authorize('admin'), async (req, res) => {
  try {
    const Testimonial = getTestimonial();
    const testimonials = await Testimonial.find().sort({ createdAt: -1 }).lean();
    res.json({ success:true, testimonials: testimonials.map(normalize) });
  } catch (err) { res.status(500).json({ success:false, message: err.message }); }
});

function optionalAuth(req, _res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (token) {
    try { req.user = jwt.verify(token, process.env.JWT_SECRET || 'krushnamcare_secret'); } catch {}
  }
  next();
}

// ── POST /testimonials — anyone (public homepage widget or logged-in patient) ─
// Public/anonymous submissions show immediately (matches the homepage widget's
// "Thank you" copy). Logged-in patients go through moderation first, matching
// the "will appear after approval" message on their review form.
router.post('/', optionalAuth, async (req, res) => {
  try {
    const Testimonial = getTestimonial();
    const { name, role='Patient', rating=5, comment, review } = req.body;
    const text = comment || review;
    if (!name || !text) return res.status(400).json({ success:false, message:'Name and review text are required' });
    const testimonial = await Testimonial.create({
      name, role, rating, comment: text,
      isApproved: !req.user, // anonymous = auto-approved; logged-in patient = needs admin approval
    });
    res.status(201).json({ success:true, testimonial: normalize(testimonial.toObject()) });
  } catch (err) { res.status(500).json({ success:false, message: err.message }); }
});

// ── PUT /testimonials/:id — admin: approve/unapprove or edit ──────────────────
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const testimonial = await getTestimonial().findByIdAndUpdate(req.params.id, req.body, { new:true });
    if (!testimonial) return res.status(404).json({ success:false, message:'Not found' });
    res.json({ success:true, testimonial: normalize(testimonial.toObject()) });
  } catch (err) { res.status(500).json({ success:false, message: err.message }); }
});

// ── DELETE /testimonials/:id — admin ──────────────────────────────────────────
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await getTestimonial().findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Testimonial deleted' });
  } catch (err) { res.status(500).json({ success:false, message: err.message }); }
});

module.exports = router;
