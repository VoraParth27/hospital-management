// server/routes/contact.js — FIXED
const express  = require('express');
const router   = express.Router();
const mongoose = require('mongoose');

function getContact() {
  if (mongoose.models.Contact) return mongoose.models.Contact;
  const s = new mongoose.Schema({
    name:String, email:String, phone:String, subject:String, message:String,
    status:{ type:String, default:'new' }, isRead:{ type:Boolean, default:false },
  },{ strict:false, timestamps:true });
  return mongoose.model('Contact', s);
}

function logActivity(data) {
  try {
    const A = mongoose.models.ActivityLog || mongoose.model('ActivityLog', new mongoose.Schema({},{ strict:false, timestamps:true }));
    A.create(data).catch(()=>{});
  } catch {}
}

const { protect, authorize } = require('../middleware/lightAuth');

// POST /contact — public
router.post('/', async (req, res) => {
  try {
    const { name, email, phone='', subject='General Inquiry', message } = req.body;
    if (!name?.trim() || !email?.trim() || !message?.trim())
      return res.status(400).json({ success:false, message:'Name, email and message are required' });

    const Contact = getContact();
    const contact = await Contact.create({ name, email, phone, subject, message, status:'new', isRead:false });

    logActivity({ userName:name, userEmail:email, activity:'Contact Message', description:`Message: "${message.slice(0,60)}..."`, resource:'Contact', status:'success' });

    res.status(201).json({ success:true, message:'Message sent successfully! We will get back to you soon.', contact });
  } catch (err) {
    res.status(500).json({ success:false, message:err.message });
  }
});

// GET /contact — admin only
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const Contact = getContact();
    const contacts = await Contact.find().sort({ createdAt:-1 }).lean();
    res.json({ success:true, contacts, total:contacts.length });
  } catch (err) {
    res.status(500).json({ success:false, message:err.message });
  }
});

// PUT /contact/:id — admin: mark read/replied
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const Contact = getContact();
    const contact = await Contact.findByIdAndUpdate(req.params.id, req.body, { new:true });
    if (!contact) return res.status(404).json({ success:false, message:'Not found' });
    res.json({ success:true, contact });
  } catch (err) {
    res.status(500).json({ success:false, message:err.message });
  }
});

// DELETE /contact/:id — admin
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await getContact().findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Deleted' });
  } catch (err) {
    res.status(500).json({ success:false, message:err.message });
  }
});

module.exports = router;
