const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  day: { type: String, enum: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  subject: { type: String, required: true },
  teacherName: { type: String, default: '' },
  room: { type: String, default: '' },
}, { _id: false });

const timetableSchema = new mongoose.Schema({
  universityCode: { type: String, required: true },
  year: { type: Number, required: true },
  department: { type: String, default: '' },
  session: { type: String, required: true },
  slots: [slotSchema],
}, { timestamps: true });

module.exports = mongoose.model('Timetable', timetableSchema);