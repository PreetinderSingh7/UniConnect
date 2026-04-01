const mongoose = require('mongoose');

const placementSchema = new mongoose.Schema({
  universityCode: { type: String, required: true },
  title: { type: String, required: true },
  company: { type: String, required: true },
  companyLogo: { type: String, default: '' },
  description: { type: String, required: true },
  type: { type: String, enum: ['on-campus', 'off-campus', 'internship', 'ppo'], default: 'on-campus' },
  eligibleYears: [{ type: Number }], // [3, 4]
  minAttendance: { type: Number, default: 75 },
  minMarks: { type: Number, default: 60 },
  package: { type: String, default: '' }, // e.g. "12 LPA"
  location: { type: String, default: '' },
  deadline: { type: Date },
  applyLink: { type: String, default: '' },
  requirements: [{ type: String }],
  status: { type: String, enum: ['active', 'closed', 'upcoming'], default: 'active' },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('Placement', placementSchema);