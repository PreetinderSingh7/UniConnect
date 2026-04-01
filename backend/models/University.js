const mongoose = require('mongoose');

const universitySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, unique: true, uppercase: true },
  address: { type: String },
  email: { type: String },
  phone: { type: String },
  logo: { type: String },
  isActive: { type: Boolean, default: true },
  activeSession: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('University', universitySchema);