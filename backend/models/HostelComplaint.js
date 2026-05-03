const mongoose = require('mongoose');

const hostelComplaintSchema = new mongoose.Schema({
  universityCode: { type: String, required: true, uppercase: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true },
  hostelApplication: { type: mongoose.Schema.Types.ObjectId, ref: 'HostelApplication' },
  roomNumber: { type: String, default: '' },
  category: {
    type: String,
    enum: ['maintenance', 'cleanliness', 'electrical', 'plumbing', 'internet', 'security', 'noise', 'food', 'other'],
    required: true,
  },
  title: { type: String, required: true },
  description: { type: String, required: true },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  status: { type: String, enum: ['open', 'in_progress', 'resolved', 'closed'], default: 'open' },
  images: [{ type: String }], // base64
  wardenNote: { type: String, default: '' },
  resolvedAt: { type: Date },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.model('HostelComplaint', hostelComplaintSchema);