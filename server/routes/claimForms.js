// server/routes/claimForms.js
const express  = require('express');
const router   = express.Router();
const mongoose = require('mongoose');

function getClaimForm() {
  if (mongoose.models.ClaimForm) return mongoose.models.ClaimForm;
  return mongoose.model('ClaimForm', new mongoose.Schema({}, { strict:false, timestamps:true }));
}

const { protect, authorize } = require('../middleware/lightAuth');

// Claim forms are a reception/admin workflow (insurance paperwork filled in
// on a patient's behalf) — patients and doctors have no reason to read,
// create, or delete them via this API.
router.get('/', protect, authorize('admin','receptionist'), async (req, res) => {
  try {
    const forms = await getClaimForm().find({ createdBy: req.user.id }).sort({ createdAt:-1 }).lean();
    res.json({ success:true, forms });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

router.post('/', protect, authorize('admin','receptionist'), async (req, res) => {
  try {
    const form = await getClaimForm().create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success:true, form });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

router.delete('/:id', protect, authorize('admin','receptionist'), async (req, res) => {
  try {
    await getClaimForm().findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Deleted' });
  } catch (err) { res.status(500).json({ success:false, message:err.message }); }
});

module.exports = router;
