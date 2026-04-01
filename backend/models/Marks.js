const mongoose = require('mongoose');

const marksSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
  universityCode: { type: String, required: true },
  st1: { type: Number, default: 0, min: 0, max: 100 },
  st2: { type: Number, default: 0, min: 0, max: 100 },
  st3: { type: Number, default: 0, min: 0, max: 100 },
  endTerm: { type: Number, default: 0, min: 0, max: 100 },
  session: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Marks', marksSchema);