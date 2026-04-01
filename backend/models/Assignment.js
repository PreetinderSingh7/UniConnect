const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  dueDate: { type: Date, required: true },
  maxMarks: { type: Number, default: 100 },
  universityCode: { type: String, required: true },
  attachments: [{ name: String, url: String }],
}, { timestamps: true });

module.exports = mongoose.model('Assignment', assignmentSchema);