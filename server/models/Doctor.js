const mongoose = require('mongoose');

const availabilitySlotSchema = new mongoose.Schema({
  day: {
    type: String,
    enum: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
  },
  startTime:   String,
  endTime:     String,
  isAvailable: { type: Boolean, default: true },
});

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name:          { type: String, required: true, trim: true },
    specialty:     { type: String, required: true },
    experience:    { type: Number, default: 0 },
    qualifications:[ String ],
    bio:           { type: String },
    fees:          { type: Number, default: 0 },
    rating:        { type: Number, default: 0, min: 0, max: 5 },
    ratingCount:   { type: Number, default: 0 },
    image:         { type: String, default: '' },
    availability:  [ availabilitySlotSchema ],
    isAvailable:   { type: Boolean, default: true },
    languages:     [ String ],
    department:    { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Doctor || mongoose.model('Doctor', doctorSchema);