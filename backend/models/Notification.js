const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['event', 'placement', 'announcement', 'assignment', 'attendance'], default: 'announcement' },
  targetRole: { type: String, enum: ['all', 'student', 'teacher'], default: 'all' },
  targetYear: { type: Number },
  universityCode: { type: String, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);