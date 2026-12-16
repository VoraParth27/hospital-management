// server/utils/doctorSync.js
//
// ROOT CAUSE of "admin Doctors page doesn't show everyone":
// a doctor is TWO documents — a User login (role:'doctor') and a Doctor profile
// (specialty, fees, bio, slots...). The admin Doctors page / public doctor list /
// doctor-side features all read the Doctor collection. Anything that made a user
// a doctor WITHOUT also creating the Doctor profile (changing the role from the
// Users page, creating a doctor through "Add User", older promotions, imported
// data...) produced a login that could sign in as doctor but never appeared.
//
// These helpers keep the two documents in sync from every direction.
const User   = require('../models/User');
const Doctor = require('../models/Doctor');
const { createDefaultSlots } = require('./slots');

// Make sure a role:'doctor' user has a linked Doctor profile. Idempotent.
async function ensureDoctorProfile(userOrId, extra = {}) {
  const user = userOrId && userOrId._id ? userOrId : await User.findById(userOrId);
  if (!user || user.role !== 'doctor') return null;

  // 1) already linked and the profile really exists
  if (user.doctorProfile) {
    const linked = await Doctor.findById(user.doctorProfile);
    if (linked) return linked;
  }
  // 2) a profile exists pointing at this user but the link on User is missing
  let profile = await Doctor.findOne({ userId: user._id });
  // 3) otherwise create one
  if (!profile) {
    profile = await Doctor.create({
      userId:        user._id,
      name:          user.name,
      specialty:     extra.specialty || user.specialty || 'General Medicine',
      experience:    Number(extra.experience ?? user.experience ?? 0) || 0,
      fees:          Number(extra.fees ?? user.fees ?? 0) || 0,
      qualifications:(extra.qualification || user.qualification || '').split(',').map(s => s.trim()).filter(Boolean),
      bio:           user.bio || '',
      department:    extra.department || user.department || '',
      image:         user.profileImage || '',
    });
    await createDefaultSlots(profile._id).catch(() => {});
  }
  await User.updateOne({ _id: user._id }, { $set: { doctorProfile: profile._id } });
  return profile;
}

// Backfill every doctor login that has no profile (self-healing; cheap when nothing to do).
async function syncAllDoctorProfiles() {
  const doctors = await User.find({ role: 'doctor' }).select('_id name doctorProfile specialty experience fees qualification department profileImage bio role').lean();
  if (!doctors.length) return 0;
  const existing = await Doctor.find({ userId: { $in: doctors.map(d => d._id) } }).select('_id userId').lean();
  const byUser = new Map(existing.map(p => [String(p.userId), p]));
  let created = 0;
  for (const u of doctors) {
    const profile = byUser.get(String(u._id));
    if (!profile) {
      await ensureDoctorProfile({ ...u, _id: u._id });
      created++;
    } else if (String(u.doctorProfile || '') !== String(profile._id)) {
      await User.updateOne({ _id: u._id }, { $set: { doctorProfile: profile._id } });
    }
  }
  return created;
}

// Next patient id based on the highest existing id (count+1 collides after deletions).
async function nextPatientId() {
  const last = await User.find({ patientId: /^P\d+$/ }).sort({ patientId: -1 }).limit(1).select('patientId').lean();
  const n = last.length ? parseInt(last[0].patientId.slice(1), 10) : 0;
  return `P${String(n + 1).padStart(6, '0')}`;
}

module.exports = { ensureDoctorProfile, syncAllDoctorProfiles, nextPatientId };
