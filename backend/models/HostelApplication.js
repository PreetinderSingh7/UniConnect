const mongoose = require('mongoose');

const hostelApplicationSchema = new mongoose.Schema({
  universityCode: { type: String, required: true, uppercase: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true },
  roomPreference: { type: String, enum: ['single', 'double', 'triple', 'quad'], default: 'quad' },
  roomNumber: { type: String, default: '' },
  status: {
    type: String,
    enum: [
      'pending',
      'approved',
      'rejected',
      'checkedout',
      'checkout_requested',
    ],
    default: 'pending',
  },
  appliedDate: { type: Date, default: Date.now },
  approvedDate: { type: Date },
  checkoutDate: { type: Date },
  checkoutReason: { type: String, default: '' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rejectionReason: { type: String, default: '' },
  emergencyContact: { type: String, default: '' },
  emergencyPhone: { type: String, default: '' },
  // Parent verification fields
  parentEmail: { type: String, default: '' },
  parentName: { type: String, default: '' },
  parentPhone: { type: String, default: '' },
  parentPhoto: { type: String, default: '' }, // base64 photo of parent
  parentPhotoVerified: { type: Boolean, default: false },
  medicalInfo: { type: String, default: '' },
  session: { type: String, default: '' },
  remarks: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('HostelApplication', hostelApplicationSchema);