const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: 'Classroom', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, default: '' },
  type: { type: String, enum: ['text', 'image', 'announcement', 'assignment'], default: 'text' },
  imageData: { type: String, default: '' },   // base64 image
  imageType: { type: String, default: '' },   // e.g. image/jpeg
  universityCode: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);