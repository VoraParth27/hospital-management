// server/models/User.js — COMPLETE SHARED MODEL FOR ALL ROLES
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const AddressSchema = new mongoose.Schema({
  street:  { type:String, default:'' },
  city:    { type:String, default:'' },
  state:   { type:String, default:'' },
  country: { type:String, default:'India' },
  zipCode: { type:String, default:'' },
}, { _id:false });

const InsuranceSchema = new mongoose.Schema({
  policyNumber:     { type:String, default:'' },
  certificateNumber:{ type:String, default:'' },
  companyTPA:       { type:String, default:'' },
  abhaNumber:       { type:String, default:'' },
  startDate:        { type:Date },
  sumInsured:       { type:Number, default:0 },
}, { _id:false });

const MedicalHistorySchema = new mongoose.Schema({
  drugAllergies:     [String],
  generalAllergies:  [String],
  currentMedication: [String],
  pastMedicalHistory:{ type:String, default:'' },
  generalHistory:    { type:String, default:'' },
  familyHistory:     { type:String, default:'' },
}, { _id:false });

const UserSchema = new mongoose.Schema({
  // ── Core fields ────────────────────────────────────────────────────────────
  name:         { type:String, required:true, trim:true },
  email:        { type:String, required:true, unique:true, lowercase:true, trim:true },
  password:     { type:String, required:true },
  role:         { type:String, enum:['admin','doctor','receptionist','patient'], default:'patient' },
  phone:        { type:String, default:'' },
  isActive:     { type:Boolean, default:true },
  profileImage: { type:String, default:'' },

  // ── Personal info ──────────────────────────────────────────────────────────
  gender:       { type:String, default:'' },
  bloodGroup:   { type:String, enum:['A+','A-','B+','B-','AB+','AB-','O+','O-',''], default:'' },
  dateOfBirth:  { type:Date },

  // ── Patient-specific ───────────────────────────────────────────────────────
  patientId:      { type:String, default:'' },   // P000001
  address:        { type:AddressSchema, default:() => ({}) },
  insurance:      { type:InsuranceSchema, default:() => ({}) },
  medicalHistory: { type:MedicalHistorySchema, default:() => ({}) },
  medicalNotes:   { type:String, default:'' },
  assignedDoctor: { type:String, default:'' },   // Doctor name or ID

  // ── Doctor-specific ────────────────────────────────────────────────────────
  specialty:      { type:String, default:'' },
  experience:     { type:Number, default:0 },
  qualification:  { type:String, default:'' },
  fees:           { type:Number, default:0 },
  bio:            { type:String, default:'' },
  isAvailable:    { type:Boolean, default:true },
  rating:         { type:Number, default:4.8 },

  // ── Receptionist-specific ─────────────────────────────────────────────────
  department:   { type:String, default:'' },
  shift:        { type:String, default:'' },

  // ── Doctor account link (points at the rich Doctor profile document) ─────
  doctorProfile:{ type: mongoose.Schema.Types.ObjectId, ref:'Doctor' },

  // ── Firebase (optional; app runs on JWT auth by default) ─────────────────
  firebaseUID:  { type:String, default:'' },

}, { timestamps:true, strict:false });

// Auto-generate patientId for patients
//
// NOTE: this project's package.json pins mongoose ^9.x, and Mongoose 9
// removed the next() callback from pre() middleware entirely — a hook
// declared as `function(next) { ...; next(); }` now finds `next` is
// `undefined` and throws "TypeError: next is not a function" the moment
// it fires, which is on every single .save()/.create() call (registration,
// admin/receptionist creating a user, password changes, etc.). Hooks must
// be plain async functions now; Mongoose just awaits the returned promise.
UserSchema.pre('save', async function() {
  if (this.role === 'patient' && !this.patientId) {
    // Highest existing id + 1 (count+1 collides once any patient is deleted).
    const last = await mongoose.model('User').find({ patientId: /^P\d+$/ }).sort({ patientId: -1 }).limit(1).select('patientId').lean();
    const n = last.length ? parseInt(last[0].patientId.slice(1), 10) : 0;
    this.patientId = `P${String(n + 1).padStart(6, '0')}`;
  }
});

// Hash password automatically whenever it's set/changed.
// Guarded so pre-hashed values (e.g. from admin routes that hash manually
// before findByIdAndUpdate) are never re-hashed.
UserSchema.pre('save', async function() {
  if (this.isModified('password') && this.password && !/^\$2[aby]\$/.test(this.password)) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

// Compare a plaintext candidate password against the stored hash.
UserSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Indexes
UserSchema.index({ email:1 });
UserSchema.index({ role:1 });
UserSchema.index({ isActive:1 });
UserSchema.index({ name:'text', email:'text', phone:'text' });

module.exports = mongoose.models.User || mongoose.model('User', UserSchema);
