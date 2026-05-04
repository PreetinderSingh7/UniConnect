const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ['present', 'absent', 'late'], default: 'absent' },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  universityCode: { type: String, default: '' },
  markedAt: { type: Date },           // exact time attendance was marked
  classStartTime: { type: String },   // e.g. "12:50"
  classEndTime: { type: String },     // e.g. "13:40"
  timetableSlot: { type: String },    // e.g. "IP - Monday 12:50-13:40"
}, { timestamps: true });

attendanceSchema.index({ classroom: 1, student: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);