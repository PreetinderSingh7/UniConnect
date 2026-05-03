const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const teacherAssignmentSchema = new mongoose.Schema({
  year: { type: Number, required: true },
  sections: [{ type: String }],
  subjectIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['superadmin', 'admin', 'teacher', 'student', 'warden'], required: true },
  universityCode: { type: String, uppercase: true, default: '' },
  rollNumber: { type: String, default: '' },
  department: { type: String, default: '' },
  year: { type: Number, enum: [1, 2, 3, 4] },
  section: { type: String, default: '' },
  phone: { type: String, default: '' },
  parentEmail: { type: String, default: '' },
  avatar: { type: String, default: '' },
  bio: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  isVerified: { type: Boolean, default: false },
  isApproved: { type: Boolean, default: true },
  otpCode: { type: String },
  otpExpires: { type: Date },
  enrolledClassrooms: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Classroom' }],
  assignedClassrooms: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Classroom' }],
  preferredSubjects: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
  teacherAssignments: [teacherAssignmentSchema],
  currentSession: { type: String, default: '' },
  // Hostel fields for students
  hostelApplication: { type: mongoose.Schema.Types.ObjectId, ref: 'HostelApplication', default: null },
  isHostelStudent: { type: Boolean, default: false },
  // Warden fields
  assignedHostel: { type: mongoose.Schema.Types.ObjectId, ref: 'Hostel', default: null },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);