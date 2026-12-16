// server/routes/services.js
const express  = require('express');
const router   = express.Router();
const mongoose = require('mongoose');

function getService() {
  if (mongoose.models.Service) return mongoose.models.Service;
  const s = new mongoose.Schema({
    title:       { type: String, required: true }, // matches the seeded data & the public Services page
    description: { type: String, default: '' },
    icon:        { type: String, default: '' },
    category:    { type: String, default: 'General' },
    features:    { type: [String], default: [] },
    price:       { type: Number, default: 0 },
    duration:    { type: String, default: '' },
    isActive:    { type: Boolean, default: true },
  }, { timestamps: true, strict: false });
  return mongoose.model('Service', s);
}

const { protect, authorize } = require('../middleware/lightAuth');

// GET /api/services — public
router.get('/', async (req, res) => {
  try {
    const Service  = getService();
    const services = await Service.find({ isActive: true }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, services });
  } catch (err) {
    console.error('GET /services error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/services/:id — public
router.get('/:id', async (req, res) => {
  try {
    const Service = getService();
    const service = await Service.findById(req.params.id).lean();
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });
    res.json({ success: true, service });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/services — admin only
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const Service = getService();
    const service = await Service.create(req.body);
    res.status(201).json({ success: true, service });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/services/:id — admin only
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const Service = getService();
    const service = await Service.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!service) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, service });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/services/:id — admin only
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const Service = getService();
    await Service.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
