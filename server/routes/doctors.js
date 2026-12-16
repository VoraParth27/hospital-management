// server/routes/doctors.js — COMPLETE INTEGRATED
// Doctor-specific data (specialty, fees, bio, rating, availability, etc.) lives
// in the dedicated Doctor collection, linked to a User account (role:'doctor')
// via Doctor.userId <-> User.doctorProfile. This file is the single source of
// truth for all doctor CRUD, the doctor's own profile/schedule, and the
// doctor-side patient/EMR/prescription/reference endpoints.
const express  = require('express');
const router   = express.Router();
const mongoose = require('mongoose');
const Doctor   = require('../models/Doctor');

function getUser()  { return require('../models/User'); }
function getModel(n){ return mongoose.models[n]||mongoose.model(n,new mongoose.Schema({},{strict:false,timestamps:true})); }

const { getSlotModel, WEEKDAY_NAMES, parseDateOnly, createDefaultSlots } = require('../utils/slots');
const { syncAllDoctorProfiles } = require('../utils/doctorSync');
const JWT_SECRET = () => process.env.JWT_SECRET || 'krushnamcare_secret';

const { protect, authorize } = require('../middleware/lightAuth');

// ── PUBLIC: All doctors list (from the real Doctor collection) ────────────────
router.get('/', async(req,res)=>{
  try{
    const { limit, specialty, department, search } = req.query;
    const q = {};
    if (specialty)   q.specialty  = specialty;
    if (department)  q.department = department;
    if (search) q.$or = [
      { name:      { $regex: search, $options:'i' } },
      { specialty: { $regex: search, $options:'i' } },
    ];

    const User = require('../models/User');
    const jwt  = require('jsonwebtoken');
    // Admin panel vs public site is decided from the token's real role.
    let isAdminView = false;
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      try { isAdminView = jwt.verify(token, JWT_SECRET()).role === 'admin'; }
      catch {}
    }

    // Self-heal: any login with role "doctor" but no Doctor profile (e.g. promoted
    // from patient on the Users page) gets its profile created before we list.
    if (isAdminView) await syncAllDoctorProfiles().catch(e => console.error('doctor sync failed:', e.message));

    // Only profiles whose login is STILL a doctor are real doctors. Someone moved
    // back to patient/receptionist must disappear from every doctor list.
    const doctorLogins = await User.find({ role:'doctor' }).select('_id doctorProfile isActive email phone profileImage').lean();
    const validUserIds = doctorLogins.filter(u => isAdminView || u.isActive !== false).map(u => u._id);
    q.userId = { $in: validUserIds };

    let query = Doctor.find(q).sort({ name:1 }).lean();
    if (limit) query = query.limit(Number(limit));
    let doctors = await query;

    // Attach account info (email/phone/status) so the admin list + edit form are complete.
    const accByUser = new Map(doctorLogins.map(u => [String(u._id), u]));
    doctors = doctors.map(d => {
      const acc = accByUser.get(String(d.userId));
      const out = { ...d };
      if (isAdminView) {
        out.email         = acc?.email || '';
        out.phone         = d.phone || acc?.phone || '';
        out.accountActive = acc ? acc.isActive !== false : true;
      }
      if (!out.image && acc?.profileImage) out.image = acc.profileImage;
      return out;
    });

    res.json({ success:true, doctors, total: doctors.length });
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── DOCTOR'S OWN PROFILE (must be registered before the generic /:id route) ──
router.get(['/profile','/my-profile'], protect, authorize('doctor'), async(req,res)=>{
  try{
    const User = getUser();
    const user = await User.findById(req.user.id).select('-password').lean();
    if(!user) return res.status(404).json({success:false,message:'Not found'});
    const profile = await Doctor.findOne({ userId:req.user.id }).lean();
    const doctor = profile
      ? { ...profile, email:user.email, phone: profile.phone || user.phone }
      : { name:user.name, email:user.email, phone:user.phone };
    res.json({success:true,doctor});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.put('/profile', protect, authorize('doctor'), async(req,res)=>{
  try{
    const User = getUser();
    const {
      name, phone, gender, dateOfBirth, address, city, state, country, // User-level
      specialty, experience, fees, bio, department,                    // Doctor-level
      qualifications, languages, image, availability,
    } = req.body;

    // Keep the basic account (login identity) in sync
    const userUpdate = {};
    if (name  !== undefined) userUpdate.name  = name;
    if (phone !== undefined) userUpdate.phone = phone;
    if (gender      !== undefined) userUpdate.gender      = gender;
    if (dateOfBirth !== undefined) userUpdate.dateOfBirth = dateOfBirth;
    if (address !== undefined) userUpdate['address.street']  = address;
    if (city    !== undefined) userUpdate['address.city']    = city;
    if (state   !== undefined) userUpdate['address.state']   = state;
    if (country !== undefined) userUpdate['address.country'] = country;
    if (Object.keys(userUpdate).length) {
      await User.findByIdAndUpdate(req.user.id, { $set:userUpdate }).catch(()=>{});
    }

    // Update the rich Doctor profile document
    const doctorUpdate = {};
    if (name           !== undefined) doctorUpdate.name           = name;
    if (specialty      !== undefined) doctorUpdate.specialty      = specialty;
    if (experience      !== undefined) doctorUpdate.experience     = experience;
    if (fees            !== undefined) doctorUpdate.fees           = fees;
    if (bio             !== undefined) doctorUpdate.bio            = bio;
    if (department      !== undefined) doctorUpdate.department     = department;
    if (qualifications  !== undefined) doctorUpdate.qualifications = qualifications;
    if (languages       !== undefined) doctorUpdate.languages      = languages;
    if (image           !== undefined) doctorUpdate.image          = image;
    if (availability    !== undefined) doctorUpdate.availability   = availability;

    let doctor = await Doctor.findOne({ userId:req.user.id });
    if (doctor) {
      Object.assign(doctor, doctorUpdate);
      await doctor.save();
    } else if (Object.keys(doctorUpdate).length) {
      doctor = await Doctor.create({
        userId: req.user.id,
        name:   name || 'Doctor',
        specialty: specialty || 'General Medicine',
        ...doctorUpdate,
      });
    }
    res.json({success:true,doctor});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── PATIENTS — accessible by admin, doctor, receptionist ─────────────────────
router.get('/patients', protect, authorize('admin','doctor','receptionist'), async(req,res)=>{
  try{
    const User=getUser();
    const {page=1,limit=15,search=''}=req.query;
    const q={role:'patient'};
    if(search.trim()) q.$or=[
      {name:{$regex:search.trim(),$options:'i'}},
      {email:{$regex:search.trim(),$options:'i'}},
      {phone:{$regex:search.trim(),$options:'i'}},
      {patientId:{$regex:search.trim(),$options:'i'}},
    ];
    const skip=(Number(page)-1)*Number(limit);
    const [users,total]=await Promise.all([
      User.find(q).select('-password').skip(skip).limit(Number(limit)).sort({createdAt:-1}).lean(),
      User.countDocuments(q),
    ]);
    res.json({success:true,users,total,pages:Math.ceil(total/Number(limit))});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.get('/patients/:id', protect, authorize('admin','doctor','receptionist'), async(req,res)=>{
  try{
    const User=getUser();
    const patient=await User.findOne({_id:req.params.id,role:'patient'}).select('-password').lean();
    if(!patient) return res.status(404).json({success:false,message:'Patient not found'});
    const emr=await getModel('EMR').findOne({$or:[{patientId:req.params.id},{patientEmail:patient.email}]}).sort({createdAt:-1}).lean();
    let appointments=[];
    try{
      appointments=await getModel('Appointment').find({
        $or:[{patient:req.params.id},{patientName:patient.name},{email:patient.email}]
      }).sort({date:-1}).limit(10).lean();
    }catch{}
    let invoices=[];
    try{
      invoices=await getModel('Invoice').find({patientName:patient.name}).sort({createdAt:-1}).limit(5).lean();
    }catch{}
    let prescriptions=[];
    try{
      prescriptions=await getModel('Prescription').find({
        $or:[{patientId:req.params.id},{patientEmail:patient.email}]
      }).sort({createdAt:-1}).limit(5).lean();
    }catch{}
    res.json({success:true,patient,emr:emr||null,appointments,invoices,prescriptions});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// Turn whatever shape the front-end sends into a safe Mongo $set for a patient.
// The User model keeps the address NESTED (address.street/city/state/country/zipCode)
// but several pages edit it as flat fields (address:'text', city, state, ...). Sending
// a string/flat fields straight into findByIdAndUpdate made Mongoose throw a CastError,
// which is why "Update patient" always failed in Patient Management.
const PATIENT_BLOCKED = ['_id','__v','createdAt','updatedAt','password','role','isActive','doctorProfile','firebaseUID','patientId'];
function buildPatientUpdate(body = {}) {
  const set = {};
  for (const [k, v] of Object.entries(body)) {
    if (PATIENT_BLOCKED.includes(k)) continue;
    if (['city','state','country','zipCode'].includes(k)) { set[`address.${k}`] = v; continue; }
    if (k === 'streetAddress') { set['address.street'] = v; continue; }
    if (k === 'address') {
      if (typeof v === 'string') set['address.street'] = v;
      else if (v && typeof v === 'object') {
        for (const [ak, av] of Object.entries(v)) if (['street','city','state','country','zipCode'].includes(ak)) set[`address.${ak}`] = av;
      }
      continue;
    }
    if (k === 'email') { const e = String(v || '').toLowerCase().trim(); if (e) set.email = e; continue; }
    if (k === 'dateOfBirth' && (v === '' || v === null)) { set.dateOfBirth = null; continue; }
    set[k] = v;
  }
  return set;
}

router.put('/patients/:id', protect, authorize('admin','doctor','receptionist'), async(req,res)=>{
  try{
    const User=getUser();
    const set = buildPatientUpdate(req.body);
    if (!Object.keys(set).length) return res.status(400).json({success:false,message:'Nothing to update'});
    // role:'patient' in the filter — staff can edit PATIENT records here, not other staff accounts.
    const patient=await User.findOneAndUpdate({_id:req.params.id,role:'patient'},{$set:set},{new:true,runValidators:true}).select('-password');
    if(!patient) return res.status(404).json({success:false,message:'Patient not found'});
    res.json({success:true,patient});
  }catch(err){
    if (err.code === 11000) return res.status(400).json({success:false,message:'That email is already used by another account'});
    if (err.name === 'CastError' || err.name === 'ValidationError') return res.status(400).json({success:false,message:err.message});
    res.status(500).json({success:false,message:err.message});
  }
});

// ── EMR ─────────────────────────────────────────────────────────────────────
router.get('/emr/:patientId', protect, authorize('admin','doctor','receptionist'), async(req,res)=>{
  try{
    const emr=await getModel('EMR').findOne({patientId:req.params.patientId}).sort({createdAt:-1}).lean();
    res.json({success:true,emr:emr||null});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.post('/emr', protect, authorize('admin','doctor'), async(req,res)=>{
  try{
    const {patientId,...rest}=req.body;
    if(!patientId) return res.status(400).json({success:false,message:'patientId required'});
    const emr=await getModel('EMR').findOneAndUpdate(
      {patientId,doctorId:req.user.id},
      {$set:{patientId,doctorId:req.user.id,...rest}},
      {new:true,upsert:true}
    );
    res.json({success:true,emr});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── PRESCRIPTIONS ─────────────────────────────────────────────────────────────
router.get('/prescription', protect, authorize('admin','doctor'), async(req,res)=>{
  try{
    const q={doctorId:req.user.id};
    if(req.query.patientId) q.patientId=req.query.patientId;
    const prescriptions=await getModel('Prescription').find(q).sort({createdAt:-1}).lean();
    res.json({success:true,prescriptions});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.post('/prescription', protect, authorize('doctor'), async(req,res)=>{
  try{
    const {patientId,...rest}=req.body;
    if(!patientId) return res.status(400).json({success:false,message:'patientId required'});
    const rx=await getModel('Prescription').create({patientId,doctorId:req.user.id,...rest});
    res.status(201).json({success:true,prescription:rx});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── REFERENCES ─────────────────────────────────────────────────────────────────
router.get('/references', protect, authorize('admin','doctor'), async(req,res)=>{
  try{
    const q=req.query.patientId?{patientId:req.query.patientId}:{doctorId:req.user.id};
    const refs=await getModel('Reference').find(q).sort({createdAt:-1}).lean();
    res.json({success:true,references:refs});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.post('/references', protect, authorize('admin','doctor'), async(req,res)=>{
  try{
    const ref=await getModel('Reference').create({...req.body,doctorId:req.user.id});
    res.status(201).json({success:true,reference:ref});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.delete('/references/:id', protect, authorize('admin','doctor'), async(req,res)=>{
  try{ await getModel('Reference').findByIdAndDelete(req.params.id); res.json({success:true,message:'Deleted'}); }
  catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── SLOTS (availability management) ───────────────────────────────────────────
// Slots are keyed by the Doctor PROFILE id (Doctor._id) — the same id the public
// booking page, the doctor directory, and the default-slot seeding all use.
// The logged-in user's id (User._id) is a different id entirely, so every route
// below first resolves "which Doctor profile belongs to this login". Earlier
// these routes used User._id directly, which meant default slots never showed
// up on a doctor's own schedule page, and slots a doctor created themselves
// never showed up for patients trying to book.
async function myDoctorId(req) {
  const profile = await Doctor.findOne({ userId: req.user.id }).select('_id').lean();
  return profile?._id || null;
}

router.get('/slots', protect, authorize('doctor'), async(req,res)=>{
  try{
    const doctorId = await myDoctorId(req);
    if (!doctorId) return res.json({ success:true, slots:[] });
    const Slot = getSlotModel();
    if (req.query.date) {
      const dayStart = parseDateOnly(req.query.date);
      const dayEnd   = new Date(dayStart); dayEnd.setUTCHours(23,59,59,999);
      const dayName  = WEEKDAY_NAMES[dayStart.getUTCDay()];
      const slots = await Slot.find({
        doctorId,
        $or: [
          // a one-off slot created for this exact calendar day
          { isRecurring: { $ne: true }, date: { $gte: dayStart, $lte: dayEnd } },
          // a recurring slot whose weekday matches, active from its start date onward
          { isRecurring: true, days: dayName, date: { $lte: dayEnd } },
        ],
      }).sort({ startTime:1 }).lean();
      return res.json({ success:true, slots });
    }
    // No date filter — used by the schedule management view to list everything.
    const slots = await Slot.find({ doctorId }).sort({ date:1 }).lean();
    res.json({success:true,slots});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.post('/slots', protect, authorize('doctor'), async(req,res)=>{
  try{
    const doctorId = await myDoctorId(req);
    if (!doctorId) {
      return res.status(400).json({ success:false, message:'No doctor profile is linked to this account, so a schedule cannot be created.' });
    }
    const { date, startTime, endTime, maxPatients, isRecurring, days } = req.body;
    if(!date || !startTime || !endTime){
      return res.status(400).json({success:false,message:'Date, start time and end time are required'});
    }
    const slot = await getSlotModel().create({
      doctorId,
      date: parseDateOnly(date),
      startTime, endTime,
      maxPatients: maxPatients || 20,
      isRecurring: !!isRecurring,
      days: isRecurring ? (days || []) : [],
      booked: 0, status: 'active',
    });
    res.status(201).json({success:true,slot});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.delete('/slots/:id', protect, authorize('doctor'), async(req,res)=>{
  try{
    const doctorId = await myDoctorId(req);
    // Scoped to the caller's own slots — previously any doctor could delete
    // any other doctor's slot just by knowing its id.
    const removed = doctorId
      ? await getSlotModel().findOneAndDelete({ _id: req.params.id, doctorId })
      : null;
    if (!removed) return res.status(404).json({ success:false, message:'Slot not found' });
    res.json({success:true,message:'Deleted'});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── PUBLIC: a specific doctor's available slots for a given date ─────────────
// Used by the booking page so patients see real availability instead of a
// generic morning/afternoon/evening choice, and a clear message when there's
// genuinely nothing open that day.
router.get('/:id/slots', async(req,res)=>{
  try{
    const { date } = req.query;
    if(!date) return res.status(400).json({success:false,message:'date is required'});
    const dayStart = parseDateOnly(date);
    const dayEnd   = new Date(dayStart); dayEnd.setUTCHours(23,59,59,999);
    const dayName  = WEEKDAY_NAMES[dayStart.getUTCDay()];
    const slots = await getSlotModel().find({
      doctorId: req.params.id,
      status: 'active',
      $or: [
        { isRecurring: { $ne: true }, date: { $gte: dayStart, $lte: dayEnd } },
        { isRecurring: true, days: dayName, date: { $lte: dayEnd } },
      ],
    }).sort({ startTime:1 }).lean();
    const available = slots.filter(s => (s.booked||0) < (s.maxPatients||20));
    res.json({ success:true, slots: available, hasAny: slots.length > 0 });
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── DOCTOR'S OWN APPOINTMENTS ──────────────────────────────────────────────────
router.get('/appointments', protect, authorize('doctor'), async(req,res)=>{
  try{
    const doctorProfile = await Doctor.findOne({ userId:req.user.id }).lean();
    const orClauses = [{ doctorName: doctorProfile?.name || '' }];
    if (doctorProfile) orClauses.push({ doctor: doctorProfile._id });
    const apts=await getModel('Appointment').find({ $or: orClauses }).sort({date:-1}).lean();
    res.json({success:true,appointments:apts});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.put('/appointments/:id/status', protect, authorize('admin','doctor','receptionist'), async(req,res)=>{
  try{
    const apt=await getModel('Appointment').findByIdAndUpdate(req.params.id,req.body,{new:true});
    res.json({success:true,appointment:apt});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── ADMIN: CREATE DOCTOR (creates login account + rich Doctor profile) ───────
router.post('/', protect, authorize('admin'), async(req,res)=>{
  try{
    const User=getUser();
    const {
      name, email, phone='', specialty, experience=0, bio='', fees=0,
      qualifications=[], languages=[], department='', availability=[], image='',
      password,
    } = req.body;
    if(!name || !email || !specialty){
      return res.status(400).json({success:false,message:'Name, email and specialty are required'});
    }

    let user = await User.findOne({ email:email.toLowerCase().trim() });
    if (user) {
      return res.status(400).json({success:false,message:'A user with this email already exists'});
    }
    user = await User.create({
      name, email:email.toLowerCase().trim(), phone,
      password: password || 'Doctor@123', // hashed automatically by the User model
      role:'doctor', isActive:true,
    });

    const doctor = await Doctor.create({
      userId:user._id, name, specialty, experience, bio, fees,
      qualifications, languages, department, availability, image, phone,
    });
    user.doctorProfile = doctor._id;
    await user.save();
    await createDefaultSlots(doctor._id).catch(()=>{}); // best-effort — doctor creation should still succeed if this fails

    res.status(201).json({success:true,doctor});
  }catch(err){
    if(err.code===11000) return res.status(400).json({success:false,message:'Email already registered'});
    res.status(500).json({success:false,message:err.message});
  }
});

// ── ADMIN: UPDATE / DELETE a doctor's rich profile ─────────────────────────────
router.put('/:id', protect, authorize('admin','doctor'), async(req,res)=>{
  try{
    const { email, password, userId, _id, __v, createdAt, updatedAt, accountActive, ratingCount, ...rest } = req.body; // account fields go through /auth or /admin/users
    if (req.user.role === 'doctor') {
      const mine = await Doctor.findOne({ userId: req.user.id }).select('_id').lean();
      if (!mine || String(mine._id) !== String(req.params.id)) {
        return res.status(403).json({ success:false, message:'You can only edit your own profile' });
      }
    }
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, rest, { new:true });
    if(!doctor) return res.status(404).json({success:false,message:'Doctor not found'});
    if (rest.name && doctor.userId) {
      await getUser().findByIdAndUpdate(doctor.userId, { name: rest.name }).catch(()=>{});
    }
    res.json({success:true,doctor});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// Activate/deactivate a doctor's login account. Separate from the destructive
// DELETE below — this is the reversible action admins actually want most of
// the time (someone's on leave, left temporarily, etc.), and it immediately
// removes them from the public site and revokes their current session too
// (see middleware/lightAuth.js and middleware/auth.js), not just future logins.
router.put('/:id/status', protect, authorize('admin'), async(req,res)=>{
  try{
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success:false, message:'isActive (boolean) is required' });
    }
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success:false, message:'Doctor not found' });
    if (!doctor.userId) return res.status(400).json({ success:false, message:'This doctor has no linked login account' });
    await getUser().findByIdAndUpdate(doctor.userId, { isActive });
    res.json({ success:true, message: isActive ? 'Doctor activated' : 'Doctor deactivated' });
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.delete('/:id', protect, authorize('admin'), async(req,res)=>{
  try{
    const doctor = await Doctor.findByIdAndDelete(req.params.id);
    if(!doctor) return res.status(404).json({success:false,message:'Doctor not found'});
    if (doctor.userId) await getUser().findByIdAndUpdate(doctor.userId, { isActive:false }).catch(()=>{});
    res.json({success:true,message:'Doctor removed'});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── PUBLIC: SINGLE DOCTOR DETAIL (must stay last — catch-all /:id) ────────────
router.get('/:id', async(req,res)=>{
  try{
    const doctor = await Doctor.findById(req.params.id).lean();
    if(!doctor) return res.status(404).json({success:false,message:'Not found'});
    if (doctor.userId) {
      const User = require('../models/User');
      const account = await User.findById(doctor.userId).select('isActive role').lean();
      if (account && (!account.isActive || account.role !== 'doctor')) {
        return res.status(404).json({ success:false, message:'This doctor is no longer available' });
      }
    }
    res.json({success:true,doctor});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

module.exports=router;
