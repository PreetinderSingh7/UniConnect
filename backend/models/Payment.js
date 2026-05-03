const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  universityCode: { type: String, required: true, uppercase: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', required: true },
  hostelApplication: { type: mongoose.Schema.Types.ObjectId, ref: 'HostelApplication' },
  type: { type: String, enum: ['monthly', 'security_deposit', 'fine', 'other'], default: 'monthly' },
  amount: { type: Number, required: true },
  month: { type: String, default: '' },
  year: { type: Number },
  status: { type: String, enum: ['pending', 'paid', 'overdue', 'waived'], default: 'pending' },
  paidAt: { type: Date },
  dueDate: { type: Date },
  receiptNumber: { type: String, unique: true },
  paymentMethod: { type: String, enum: ['cash', 'online', 'bank_transfer', 'upi'], default: 'cash' },
  transactionId: { type: String, default: '' },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: { type: String, default: '' },
}, { timestamps: true });

paymentSchema.pre('save', async function(next) {
  if (!this.receiptNumber) {
    const count = await mongoose.model('Payment').countDocuments();
    this.receiptNumber = `RCP${Date.now().toString().slice(-6)}${count + 1}`;
  }
  next();
});

module.exports = mongoose.model('Payment', paymentSchema);