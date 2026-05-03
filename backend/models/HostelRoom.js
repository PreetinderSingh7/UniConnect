const mongoose = require('mongoose');

const hostelRoomSchema = new mongoose.Schema({
  hostelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true },
  universityCode: { type: String, required: true },
  roomNumber: { type: String, required: true },
  floor: { type: Number, default: 0 },
  type: { type: String, enum: ['single', 'double', 'triple', 'dormitory'], default: 'double' },
  capacity: { type: Number, default: 2 },
  occupied: { type: Number, default: 0 },
  amenities: [String],
  isAvailable: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('HostelRoom', hostelRoomSchema);