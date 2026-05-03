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
  type: { type: String, enum: ['day', 'overnight', 'weekend', 'emergency'], default: 'day' },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'used', 'expired'], default: 'pending' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  rejectionReason: { type: String, default: '' },
  parentConsent: { type: Boolean, default: false },
  contactDuringLeave: { type: String, default: '' },
  actualReturnDate: { type: Date },
  remarks: { type: String, default: '' },
  passNumber: { type: String, unique: true },
}, { timestamps: true });

// Auto-generate pass number
gatePassSchema.pre('save', async function(next) {
  if (!this.passNumber) {
    const count = await mongoose.model('GatePass').countDocuments();
    this.passNumber = `GP${Date.now().toString().slice(-6)}${count + 1}`;
  }
  next();
});

module.exports = mongoose.model('GatePass', gatePassSchema);