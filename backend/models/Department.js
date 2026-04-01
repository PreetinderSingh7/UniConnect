const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, trim: true, uppercase: true },
  universityCode: { type: String, required: true },
  description: { type: String, default: '' },
  headOfDepartment: { type: String, default: '' },
  totalSeats: { type: Number, default: 60 },
}, { timestamps: true });

departmentSchema.index({ code: 1, universityCode: 1 }, { unique: true });
module.exports = mongoose.model('Department', departmentSchema);