const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    // ── Linked appointment (patient/doctor already have accounts) ─────────
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
    },
    date:              { type: Date,   required: true },
    timeSlot:          { type: String },
    status: {
      type: String,
      enum: ['pending', 'approved', 'cancelled', 'completed'],
      default: 'pending',
    },
    reason:             { type: String },
    notes:              { type: String },
    prescription:       { type: String },
    bookedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cancellationReason: { type: String },
    fee:                { type: Number },
    isPaid:             { type: Boolean, default: false },

    // ── Public/guest booking (no account yet — from the website widget) ───
    patientName:     { type: String },
    phone:           { type: String },
    email:           { type: String },
    department:      { type: String },
    doctorName:      { type: String },
    preferredTime:   { type: String },
    referenceNumber: { type: String },
    source:          { type: String, default: 'app' }, // 'app' | 'public-website'
  },
  { timestamps: true, strict: false }
);

module.exports = mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);