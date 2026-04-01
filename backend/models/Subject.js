const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true },
  year: { type: Number, required: true, enum: [1, 2, 3, 4] },
  department: { type: String },
  universityCode: { type: String, required: true },
  credits: { type: Number, default: 4 },
}, { timestamps: true });

module.exports = mongoose.model('Subject', subjectSchema);