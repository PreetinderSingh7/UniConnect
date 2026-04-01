const mongoose = require('mongoose');

const classroomSchema = new mongoose.Schema({
  name: { type: String, required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  year: { type: Number, required: true },
  section: { type: String, default: 'General' },
  session: { type: String, default: '' },
  department: { type: String, default: '' },
  universityCode: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  code: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Classroom', classroomSchema);