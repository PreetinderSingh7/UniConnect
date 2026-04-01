const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ['present', 'absent', 'late'], default: 'absent' },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  universityCode: { type: String, default: '' },
}, { timestamps: true });

// Correct compound index — no studentId, no subjectId
attendanceSchema.index({ classroom: 1, student: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);

// db.attendances.dropIndex("studentId_1_subjectId_1_date_1")