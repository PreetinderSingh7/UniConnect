const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  roomNumber: { type: String, required: true },
  floor: { type: String, default: '' },
  capacity: { type: Number, default: 4 },
  occupied: { type: Number, default: 0 },
  type: { type: String, enum: ['single', 'double', 'triple', 'quad'], default: 'quad' },
  amenities: [String],
}, { _id: true });

const hostelSchema = new mongoose.Schema({
  universityCode: { type: String, required: true, uppercase: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['boys', 'girls', 'mixed'], default: 'boys' },
  address: { type: String, default: '' },
  totalRooms: { type: Number, default: 0 },
  totalCapacity: { type: Number, default: 0 },
  monthlyFee: { type: Number, default: 0 },
  securityDeposit: { type: Number, default: 0 },
  facilities: [String],
  rooms: [roomSchema],
  warden: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  isActive: { type: Boolean, default: true },
  description: { type: String, default: '' },
  contactPhone: { type: String, default: '' },
  rules: [String],
}, { timestamps: true });

module.exports = mongoose.model('Hostel', hostelSchema);