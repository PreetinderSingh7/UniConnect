const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, default: '' },
  imageData: { type: String, default: '' }, // base64 image
  imageType: { type: String, default: '' }, // mime type e.g. image/jpeg
  type: { type: String, enum: ['text', 'announcement', 'assignment', 'image'], default: 'text' },
  universityCode: { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);