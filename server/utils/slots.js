// server/utils/slots.js
// Shared Slot model + helpers (used by routes/doctors.js and utils/doctorSync.js)
const mongoose = require('mongoose');

// Proper schema (not the generic strict:false fallback) so `date` is stored
// as a real BSON Date — a plain ISO string would never match a $gte/$lte
// range query against Date objects.
function getSlotModel() {
  return mongoose.models.Slot || mongoose.model('Slot', new mongoose.Schema({
    doctorId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date:        { type: Date, required: true },
    startTime:   { type: String, required: true },
    endTime:     { type: String, required: true },
    maxPatients: { type: Number, default: 20 },
    booked:      { type: Number, default: 0 },
    status:      { type: String, default: 'active' },
    isRecurring: { type: Boolean, default: false },
    days:        { type: [String], default: [] },
  }, { timestamps: true }));
}

const WEEKDAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

// Parses "YYYY-MM-DD" as a UTC-midnight Date (avoids timezone day-shift bugs).
function parseDateOnly(str) {
  const [y, m, d] = String(str).split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 0, 0, 0, 0));
}

// Every new doctor gets a default weekly schedule so they're bookable from day one.
async function createDefaultSlots(doctorId) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const startKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const weekdays = ['Monday','Tuesday','Wednesday','Thursday','Friday'];
  await getSlotModel().create([
    { doctorId, date: parseDateOnly(startKey), startTime:'09:00 AM', endTime:'01:00 PM', maxPatients:15, isRecurring:true, days:weekdays,       booked:0, status:'active' },
    { doctorId, date: parseDateOnly(startKey), startTime:'05:00 PM', endTime:'08:00 PM', maxPatients:10, isRecurring:true, days:weekdays,       booked:0, status:'active' },
    { doctorId, date: parseDateOnly(startKey), startTime:'10:00 AM', endTime:'01:00 PM', maxPatients:10, isRecurring:true, days:['Saturday'],   booked:0, status:'active' },
  ]);
}

module.exports = { getSlotModel, WEEKDAY_NAMES, parseDateOnly, createDefaultSlots };
