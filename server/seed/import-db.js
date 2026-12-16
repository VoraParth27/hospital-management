// server/seed/import-db.js
//
// Imports the REAL KrushnamCare database export (server/seed/data/*.json) into
// MongoDB, exactly as provided — no invented/dummy data. Run once against a
// fresh database:
//
//   node seed/import-db.js
//
// It is safe to re-run: each collection is fully replaced (dropped, then
// re-inserted) so you always end up with a clean copy of the real dataset.
//
// After import it also makes sure a small, DOCUMENTED set of demo accounts
// have a known password so you can actually log in and test every role.
// Everything else (patients, appointments, invoices, services, etc.) is
// imported completely unmodified from the export.

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs       = require('fs');
const path     = require('path');
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const DATA_DIR = path.join(__dirname, 'data');

// Maps each dump file to the MongoDB collection it belongs in.
const COLLECTIONS = {
  'users.json':            'users',
  'doctors.json':          'doctors',
  'appointments.json':     'appointments',
  'services.json':         'services',
  'testimonials.json':     'testimonials',
  'contacts.json':         'contacts',
  'invoices.json':         'invoices',
  'medicines.json':        'medicines',
  'inventories.json':      'inventories',
  'hospitalsettings.json': 'hospitalsettings',
  'groups.json':           'groups',
  'permissions.json':      'permissions',
  'activitylogs.json':     'activitylogs',
};

// Recursively convert Extended-JSON markers ({ $oid }, { $date }) — and any
// plain ISO-8601 date STRING — into real ObjectId / Date instances, so
// MongoDB stores proper types instead of strings.
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z?$/;

function reviveValue(value) {
  if (Array.isArray(value)) return value.map(reviveValue);
  if (value && typeof value === 'object') {
    if (typeof value.$oid === 'string')  return new mongoose.Types.ObjectId(value.$oid);
    if (typeof value.$date === 'string') return new Date(value.$date);
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = reviveValue(v);
    return out;
  }
  if (typeof value === 'string' && ISO_DATE_RE.test(value)) return new Date(value);
  return value;
}

// A handful of doctor accounts in the export were seeded with passwords we
// don't have the plaintext for. Everyone else already matches the
// documented demo credentials in DEPLOYMENT.md. We reset ONLY these to the
// same documented "Doctor@123" password so every doctor account is usable
// for testing; nothing else about the record changes.
const KNOWN_LOGINS = {
  'admin@krushnamcare.com':        'Admin@123',
  'dr.johnson@krushnamcare.com':   'Doctor@123',
  'dr.chen@krushnamcare.com':      'Doctor@123',
  'dr.sharma@krushnamcare.com':    'Doctor@123',
  'dr.wilson@krushnamcare.com':    'Doctor@123',
  'reception@krushnamcare.com':    'Recep@123',
  'patient1@krushnamcare.com':     'Patient@123',
  'patient2@krushnamcare.com':     'Patient@123',
};

async function run() {
  if (!process.env.MONGODB_URI) {
    console.error('❌ MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in first.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ MongoDB connected:', mongoose.connection.name);
  const db = mongoose.connection.db;

  for (const [file, collectionName] of Object.entries(COLLECTIONS)) {
    const filePath = path.join(DATA_DIR, file);
    if (!fs.existsSync(filePath)) {
      console.log(`⏭  Skipping ${collectionName} — ${file} not found`);
      continue;
    }
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const docs = raw.map(reviveValue);

    await db.collection(collectionName).deleteMany({});
    if (docs.length) {
      await db.collection(collectionName).insertMany(docs);
    }
    console.log(`📥 ${collectionName.padEnd(18)} ${docs.length} document(s) imported`);
  }

  // Re-hash the handful of known-password demo accounts so every role can
  // actually be logged into for testing (see KNOWN_LOGINS above).
  const usersCol = db.collection('users');
  for (const [email, plaintext] of Object.entries(KNOWN_LOGINS)) {
    const hash = await bcrypt.hash(plaintext, 10);
    const result = await usersCol.updateOne({ email }, { $set: { password: hash } });
    if (result.matchedCount) {
      console.log(`🔑 ${email.padEnd(28)} password set to "${plaintext}"`);
    }
  }

  // Link each doctor User document to its rich Doctor profile document
  // (User.doctorProfile -> Doctor._id), matching the relationship the API
  // relies on, in case the export didn't already set it.
  const doctorsCol = db.collection('doctors');
  const doctorDocs = await doctorsCol.find({}).toArray();
  for (const doc of doctorDocs) {
    await usersCol.updateOne({ _id: doc.userId }, { $set: { doctorProfile: doc._id } });
  }

  // The export has no slots.json — none of the seeded doctors have any
  // bookable availability at all otherwise. Give each one a sensible
  // default weekly schedule (matching what a newly-created doctor gets
  // automatically via the admin "add doctor" form) so the app is testable
  // end-to-end right after import, instead of every calendar being empty.
  const slotsCol = db.collection('slots');
  await slotsCol.deleteMany({});
  const today = new Date(); today.setUTCHours(0,0,0,0);
  const weekdayStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const defaultSlotsFor = (doctorId) => ([
    { doctorId, date: weekdayStart, startTime:'09:00 AM', endTime:'01:00 PM', maxPatients:15, isRecurring:true, days:['Monday','Tuesday','Wednesday','Thursday','Friday'], booked:0, status:'active' },
    { doctorId, date: weekdayStart, startTime:'05:00 PM', endTime:'08:00 PM', maxPatients:10, isRecurring:true, days:['Monday','Tuesday','Wednesday','Thursday','Friday'], booked:0, status:'active' },
    { doctorId, date: weekdayStart, startTime:'10:00 AM', endTime:'01:00 PM', maxPatients:10, isRecurring:true, days:['Saturday'], booked:0, status:'active' },
  ]);
  let slotCount = 0;
  for (const doc of doctorDocs) {
    const docs = defaultSlotsFor(doc._id);
    await slotsCol.insertMany(docs);
    slotCount += docs.length;
  }
  console.log(`📥 slots              ${slotCount} document(s) created (default weekly schedule for each doctor)`);

  console.log('\n✅ Import complete. You can now log in with the credentials in DEPLOYMENT.md.');
  await mongoose.disconnect();
}

run().catch(err => {
  console.error('❌ Import failed:', err);
  process.exit(1);
});
