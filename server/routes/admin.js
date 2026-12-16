// server/routes/admin.js — COMPLETE INTEGRATED CRUD
const express  = require('express');
const router   = express.Router();
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const { protect, authorize } = require('../middleware/lightAuth');
const { ensureDoctorProfile, nextPatientId } = require('../utils/doctorSync');

// ── Shared helpers ────────────────────────────────────────────────────────────
function getUser()     { return require('../models/User'); }
function getModel(n,s) { return mongoose.models[n]||mongoose.model(n,new mongoose.Schema(s||{},{strict:false,timestamps:true})); }
const getGroup       = ()=>getModel('Group');
const getPermission  = ()=>getModel('Permission');
const getActivityLog = ()=>getModel('ActivityLog');
const getSettings    = ()=>getModel('HospitalSettings');
const getMedicine    = ()=>getModel('Medicine',{name:String,category:String,stock:Number,unit:String,price:Number,isActive:{type:Boolean,default:true}});

// Every route in this file requires a logged-in user; most are admin-only.
// A few (noted below) are also usable by receptionist/doctor because the
// live front-end genuinely needs them (patient registration, medicine list,
// hospital settings for the claim-form template).
router.use(protect);
router.use((req, res, next) => {
  const OPEN_TO_STAFF = [
    ['POST', '/users',    ['receptionist']],            // receptionist registers new patients
    ['GET',  '/settings', ['receptionist','doctor','patient']], // hospital info: claim forms, invoice letterhead
    ['GET',  '/medicines',['receptionist','doctor']],   // medicine list for prescriptions/billing
  ];
  const match = OPEN_TO_STAFF.find(([m, p]) => req.method === m && req.path === p);
  const allowedRoles = match ? ['admin', ...match[2]] : ['admin'];
  if (!allowedRoles.includes(req.user?.role)) {
    return res.status(403).json({ success:false, message:'Not authorized for this resource' });
  }
  next();
});

function log(data){
  try{ getActivityLog().create(data).catch(()=>{}); }catch{}
}

// ── USERS — Full CRUD (shared with all modules) ───────────────────────────────
router.get('/users', protect, async(req,res)=>{
  try{
    const User=getUser();
    const {page=1,limit=20,search='',role,status}=req.query;
    const q={};
    if(role&&role!=='all') q.role=role;
    if(status==='active')  q.isActive=true;
    if(status==='inactive')q.isActive=false;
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
    const stats={
      totalUsers:    await User.countDocuments(),
      activeUsers:   await User.countDocuments({isActive:true}),
      patients:      await User.countDocuments({role:'patient'}),
      doctors:       await User.countDocuments({role:'doctor'}),
      receptionists: await User.countDocuments({role:'receptionist'}),
      groups:        await getGroup().countDocuments().catch(()=>0),
      permissions:   await getPermission().countDocuments().catch(()=>0),
      activityLogs:  await getActivityLog().countDocuments().catch(()=>0),
    };
    res.json({success:true,users,total,pages:Math.ceil(total/Number(limit)),stats});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

router.post('/users', protect, async(req,res)=>{
  try{
    const User=getUser();
    // Receptionists may only register PATIENTS — never mint staff/admin accounts.
    const role = req.user?.role === 'admin' ? (req.body.role || 'patient') : 'patient';
    const {name,email,password,phone='', address,insurance,medicalHistory, gender,bloodGroup,dateOfBirth,profileImage,medicalNotes,assignedDoctor,specialty,experience,fees,qualification,department}=req.body;
    if(!name||!email||!password) return res.status(400).json({success:false,message:'Name, email and password required'});
    if(!['admin','doctor','receptionist','patient'].includes(role)) return res.status(400).json({success:false,message:'Invalid role'});
    const exists=await User.findOne({email:email.toLowerCase().trim()});
    if(exists) return res.status(400).json({success:false,message:'Email already registered'});
    const user=await User.create({
      name,email:email.toLowerCase().trim(),password,role,phone,isActive:true, // password is hashed by the User model
      address:address||{},insurance:insurance||{},medicalHistory:medicalHistory||{},
      gender:gender||'',bloodGroup:bloodGroup||'',dateOfBirth:dateOfBirth||null,
      profileImage:profileImage||'',medicalNotes:medicalNotes||'',
      assignedDoctor:assignedDoctor||'',
      specialty:specialty||'',experience:experience||0,fees:fees||0,qualification:qualification||'',department:department||'',
    });
    // A doctor login must come with a Doctor profile, otherwise it never shows up in the Doctors page.
    if (role==='doctor') await ensureDoctorProfile(user);
    log({userName:req.user?.name,userEmail:req.user?.email,activity:'User Created',description:`${role} account created: ${name}`,resource:'Users',status:'success'});
    const out=user.toObject(); delete out.password;
    res.status(201).json({success:true,user:out});
  }catch(err){
    if(err.code===11000) return res.status(400).json({success:false,message:'Email already registered'});
    res.status(500).json({success:false,message:err.message});
  }
});

router.get('/users/:id', protect, async(req,res)=>{
  try{
    const User=getUser();
    const user=await User.findById(req.params.id).select('-password').lean();
    if(!user) return res.status(404).json({success:false,message:'User not found'});
    res.json({success:true,user});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// Fields an admin edit must never overwrite blindly (identity / internal links).
const USER_PROTECTED = ['_id','__v','createdAt','updatedAt','doctorProfile','firebaseUID','patientId','password'];

router.put('/users/:id', protect, async(req,res)=>{
  try{
    const User=getUser();
    const before = await User.findById(req.params.id).select('role isActive doctorProfile patientId').lean();
    if (!before) return res.status(404).json({success:false,message:'Not found'});

    const {password,...rest}=req.body;
    const update={...rest};
    USER_PROTECTED.forEach(k=>delete update[k]);
    if (update.email) update.email = String(update.email).toLowerCase().trim();
    if (update.role && !['admin','doctor','receptionist','patient'].includes(update.role)) {
      return res.status(400).json({success:false,message:'Invalid role'});
    }

    // Safety: an admin must not lock themselves out by demoting/deactivating their own account.
    const isSelf = String(req.user.id) === String(req.params.id);
    if (isSelf && ((update.role && update.role !== 'admin') || update.isActive === false)) {
      return res.status(400).json({success:false,message:'You cannot change your own role or deactivate your own account'});
    }

    if(password) update.password=await bcrypt.hash(password,10);

    // A patient id is only auto-generated on save(); findByIdAndUpdate skips that hook,
    // so someone moved INTO the patient role would never get one.
    if (update.role === 'patient' && !before.patientId) update.patientId = await nextPatientId();

    const user=await User.findByIdAndUpdate(req.params.id,{$set:update},{new:true,runValidators:true}).select('-password');
    if(!user) return res.status(404).json({success:false,message:'Not found'});

    // Role → doctor: make sure the Doctor profile exists (this is what makes the
    // person appear on Admin → Doctors, the public site, and the doctor dashboard).
    let doctorProfileCreated = false;
    if (user.role === 'doctor') {
      const had = !!before.doctorProfile;
      const profile = await ensureDoctorProfile(user, update);
      doctorProfileCreated = !!profile && !had;
    }

    log({userName:req.user?.name,userEmail:req.user?.email,activity:'User Updated',description:`Updated user: ${user.name}${update.role && update.role!==before.role ? ` (role ${before.role} → ${update.role})` : ''}`,resource:'Users',status:'success'});
    res.json({success:true,user,doctorProfileCreated});
  }catch(err){
    if(err.code===11000) return res.status(400).json({success:false,message:'Email already registered'});
    res.status(500).json({success:false,message:err.message});
  }
});

router.delete('/users/:id', protect, async(req,res)=>{
  try{
    const User=getUser();
    if (String(req.user.id) === String(req.params.id)) {
      return res.status(400).json({success:false,message:'You cannot delete your own account'});
    }
    const u=await User.findByIdAndDelete(req.params.id);
    if(!u) return res.status(404).json({success:false,message:'Not found'});
    // Remove the orphaned Doctor profile so it doesn't linger on the public site.
    await require('../models/Doctor').deleteMany({ userId: u._id }).catch(()=>{});
    log({userName:req.user?.name,userEmail:req.user?.email,activity:'User Deleted',description:`Deleted user: ${u.name}`,resource:'Users',status:'success'});
    res.json({success:true,message:'User deleted'});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── GROUPS ────────────────────────────────────────────────────────────────────
router.get('/groups',protect,async(req,res)=>{
  try{ const g=await getGroup().find().sort({createdAt:-1}).lean(); res.json({success:true,groups:g}); }
  catch(err){res.status(500).json({success:false,message:err.message});}
});
router.post('/groups',protect,async(req,res)=>{
  try{ const g=await getGroup().create(req.body); res.status(201).json({success:true,group:g}); }
  catch(err){res.status(500).json({success:false,message:err.message});}
});
router.put('/groups/:id',protect,async(req,res)=>{
  try{
    const g=await getGroup().findByIdAndUpdate(req.params.id,req.body,{new:true});
    if(!g) return res.status(404).json({success:false,message:'Group not found'});
    res.json({success:true,group:g});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});
router.delete('/groups/:id',protect,async(req,res)=>{
  try{ await getGroup().findByIdAndDelete(req.params.id); res.json({success:true,message:'Deleted'}); }
  catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── PERMISSIONS ───────────────────────────────────────────────────────────────
router.get('/permissions',protect,async(req,res)=>{
  try{
    const {page=1,limit=15}=req.query;
    const skip=(Number(page)-1)*Number(limit);
    const [permissions,total]=await Promise.all([
      getPermission().find().skip(skip).limit(Number(limit)).sort({name:1}).lean(),
      getPermission().countDocuments(),
    ]);
    res.json({success:true,permissions,total,pages:Math.ceil(total/Number(limit))});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});
router.post('/permissions',protect,async(req,res)=>{
  try{ const p=await getPermission().create(req.body); res.status(201).json({success:true,permission:p}); }
  catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── ACTIVITY LOGS ─────────────────────────────────────────────────────────────
router.get('/activity-logs',protect,async(req,res)=>{
  try{
    const {limit=50,page=1}=req.query;
    const skip=(Number(page)-1)*Number(limit);
    const [logs,total]=await Promise.all([
      getActivityLog().find().skip(skip).limit(Number(limit)).sort({createdAt:-1}).lean(),
      getActivityLog().countDocuments(),
    ]);
    res.json({success:true,logs,total,pages:Math.ceil(total/Number(limit))});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});
router.post('/activity-logs/manual',protect,async(req,res)=>{
  try{
    const l=await getActivityLog().create({...req.body,userName:req.body.userName||req.user?.name,userEmail:req.body.userEmail||req.user?.email});
    res.status(201).json({success:true,log:l});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});
router.delete('/activity-logs',protect,async(req,res)=>{
  try{ await getActivityLog().deleteMany({}); res.json({success:true,message:'Logs cleared'}); }
  catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── MEDICINES ─────────────────────────────────────────────────────────────────
router.get('/medicines',protect,async(req,res)=>{
  try{
    const {search=''}=req.query;
    const q=search?{name:{$regex:search,$options:'i'}}:{};
    const m=await getMedicine().find(q).sort({name:1}).lean();
    res.json({success:true,medicines:m});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});
router.post('/medicines',protect,async(req,res)=>{
  try{ const m=await getMedicine().create(req.body); res.status(201).json({success:true,medicine:m}); }
  catch(err){res.status(500).json({success:false,message:err.message});}
});
router.put('/medicines/:id',protect,async(req,res)=>{
  try{ const m=await getMedicine().findByIdAndUpdate(req.params.id,req.body,{new:true}); res.json({success:true,medicine:m}); }
  catch(err){res.status(500).json({success:false,message:err.message});}
});
router.delete('/medicines/:id',protect,async(req,res)=>{
  try{ await getMedicine().findByIdAndDelete(req.params.id); res.json({success:true,message:'Deleted'}); }
  catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── SETTINGS ──────────────────────────────────────────────────────────────────
router.get('/settings',async(req,res)=>{
  try{
    let s=await getSettings().findOne().lean();
    if(!s) s={hospitalName:'KrushnamCare Hospital',phone:'022-40709812',email:'contact@krushnamcare.com',city:'Mumbai',state:'Maharashtra',defaultTaxRate:18};
    res.json({success:true,settings:s});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});
router.put('/settings',protect,async(req,res)=>{
  try{
    const s=await getSettings().findOneAndUpdate({},req.body,{new:true,upsert:true});
    log({userName:req.user?.name,userEmail:req.user?.email,activity:'Settings Updated',description:'Hospital settings updated',resource:'Settings',status:'success'});
    res.json({success:true,settings:s});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});
// The admin Settings page saves each tab (basic info / logo / invoice
// template) separately, but they're all just fields on the one settings doc.
router.put('/settings/basic',protect,async(req,res)=>{
  try{
    const s=await getSettings().findOneAndUpdate({},req.body,{new:true,upsert:true});
    res.json({success:true,settings:s});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});
router.put('/settings/logo',protect,async(req,res)=>{
  try{
    const s=await getSettings().findOneAndUpdate({},req.body,{new:true,upsert:true});
    res.json({success:true,settings:s});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});
router.put('/settings/invoice',protect,async(req,res)=>{
  try{
    const s=await getSettings().findOneAndUpdate({},req.body,{new:true,upsert:true});
    res.json({success:true,settings:s});
  }catch(err){res.status(500).json({success:false,message:err.message});}
});

// ── INVENTORY ─────────────────────────────────────────────────────────────────
const getInventory = () => getModel('Inventory', {
  medicine:      { type: mongoose.Schema.Types.ObjectId, ref:'Medicine' },
  medicineName:  String, manufacturer: String, batchNo: String,
  stock:         { type:Number, default:0 },
  unit:          { type:String, default:'units' },
  expiryDate:    Date,
  purchasePrice: { type:Number, default:0 },
  sellingPrice:  { type:Number, default:0 },
  status:        { type:String, default:'active' },
  supplier:      String, location: String,
});

router.get('/inventory', async (req, res) => {
  try {
    const { search = '', status } = req.query;
    const q = {};
    if (search) q.medicineName = { $regex: search, $options: 'i' };
    if (status && status !== 'all') q.status = status;
    const items = await getInventory().find(q).sort({ createdAt: -1 }).lean();
    res.json({ success:true, items, inventory: items });
  } catch (err) { res.status(500).json({ success:false, message: err.message }); }
});

router.post('/inventory', async (req, res) => {
  try {
    const item = await getInventory().create(req.body);
    log({ userName:req.user?.name, userEmail:req.user?.email, activity:'Inventory Item Added', description:`Added ${item.itemName || item.medicine}`, resource:'Inventory', status:'success' });
    res.status(201).json({ success:true, item });
  } catch (err) { res.status(500).json({ success:false, message: err.message }); }
});

router.put('/inventory/:id', async (req, res) => {
  try {
    const item = await getInventory().findByIdAndUpdate(req.params.id, req.body, { new:true });
    if (!item) return res.status(404).json({ success:false, message:'Item not found' });
    res.json({ success:true, item });
  } catch (err) { res.status(500).json({ success:false, message: err.message }); }
});

router.delete('/inventory/:id', async (req, res) => {
  try {
    await getInventory().findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Deleted' });
  } catch (err) { res.status(500).json({ success:false, message: err.message }); }
});

// ── MASTER DATA ────────────────────────────────────────────────────────────────
router.get('/master',protect,async(req,res)=>{
  res.json({success:true,data:{
    departments:['Cardiology','Neurology','Orthopedics','Pediatrics','General Medicine','Gynecology','Dermatology','Ophthalmology'],
    bloodGroups:['A+','A-','B+','B-','AB+','AB-','O+','O-'],
    statuses:['pending','approved','in-progress','completed','cancelled'],
  }});
});

module.exports=router;
