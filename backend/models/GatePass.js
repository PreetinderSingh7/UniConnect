const mongoose = require('mongoose');

const gatePassSchema = new mongoose.Schema({
  universityCode: { type: String, required: true, uppercase: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true },
  reason: { type: String, required: true },
  destination: { type: String, required: true },
  outDate: { type: Date, required: true },
  outTime: { type: String, required: true },
  returnDate: { type: Date, required: true },
  returnTime: { type: String, required: true },
  type: {
    type: String,
    enum: ['day', 'overnight', 'weekend', 'emergency'],
    default: 'day',
  },
  status: {
    type: String,
    enum: [
      'pending',           // just submitted
      'parent_notified',   // email sent to parent, waiting for their selfie
      'parent_approved',   // parent clicked approve link and took selfie
      'parent_rejected',   // parent clicked reject
      'warden_review',     // ready for warden face verification
      'approved',          // warden approved
      'rejected',          // warden rejected
      'used',
      'expired',
    ],
    default: 'pending',
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  rejectionReason: { type: String, default: '' },
  // Parent verification
  parentEmail: { type: String, default: '' },
  parentName: { type: String, default: '' },
  parentVerificationToken: { type: String, default: '' },
  parentSelfie: { type: String, default: '' },        // base64 selfie taken by parent
  parentApprovedAt: { type: Date },
  parentRejectedAt: { type: Date },
  parentRejectionReason: { type: String, default: '' },
  // Warden face verification
  wardenFaceVerified: { type: Boolean, default: false },
  wardenFaceNote: { type: String, default: '' },
  contactDuringLeave: { type: String, default: '' },
  parentConsent: { type: Boolean, default: false },
  actualReturnDate: { type: Date },
  remarks: { type: String, default: '' },
  passNumber: { type: String, unique: true },
}, { timestamps: true });

gatePassSchema.pre('save', async function (next) {
  if (!this.passNumber) {
    const count = await mongoose.model('GatePass').countDocuments();
    this.passNumber = `GP${Date.now().toString().slice(-6)}${count + 1}`;
  }
  next();
});

module.exports = mongoose.model('GatePass', gatePassSchema);