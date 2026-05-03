const mongoose = require('mongoose');

const hostelDocumentSchema = new mongoose.Schema({
  universityCode: { type: String, required: true, uppercase: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hostelApplication: { type: mongoose.Schema.Types.ObjectId, ref: 'HostelApplication' },
  type: {
    type: String,
    enum: ['id_proof', 'address_proof', 'photo', 'medical_certificate', 'parent_consent', 'fee_receipt', 'other'],
    required: true,
  },
  name: { type: String, required: true },
  fileData: { type: String, required: true }, // base64
  fileType: { type: String, default: 'image/jpeg' },
  fileSize: { type: Number, default: 0 },
  status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: { type: Date },
  rejectionReason: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('HostelDocument', hostelDocumentSchema);