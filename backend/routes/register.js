const express = require('express');
const router = express.Router();
const User = require('../models/User');
const University = require('../models/University');
const Subject = require('../models/Subject');
const Classroom = require('../models/Classroom');
const { sendOTPEmail } = require('../utils/emailService');
const { generateOTP } = require('../utils/generateCode');
const nodemailer = require('nodemailer');

global.regOtpStore = global.regOtpStore || new Map();

const makeTransporter = () => nodemailer.createTransport({
  host: process.env.EMAIL_HOST, port: Number(process.env.EMAIL_PORT), secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const notifyAdminTeacherRequest = async (teacherName, teacherEmail, uniName, adminEmail) => {
  try {
    await makeTransporter().sendMail({
      from: `"UniConnect" <${process.env.EMAIL_USER}>`,
      to: adminEmail,
      subject: '🔔 New Teacher Registration Pending Approval',
      html: `<div style="font-family:Arial,sans-serif;background:#0d0d2b;color:#fff;padding:30px;border-radius:12px;max-width:500px">
        <h2 style="color:#7c3aed">New Teacher Registration</h2>
        <p><strong>${teacherName}</strong> (${teacherEmail}) has registered at <strong>${uniName}</strong>.</p>
        <p>Please login to the admin panel to approve or reject.</p>
        <div style="background:#1a1a3e;padding:15px;border-radius:8px;margin-top:15px">
          <p style="color:#06b6d4;margin:0">Admin Panel → Manage Teachers → Pending Approvals</p>
        </div></div>`,
    });
  } catch (e) { console.log('Admin notify error:', e.message); }
};

const sendTeacherApprovalEmail = async (teacherEmail, teacherName, uniName) => {
  try {
    await makeTransporter().sendMail({
      from: `"UniConnect" <${process.env.EMAIL_USER}>`,
      to: teacherEmail,
      subject: '✅ Your Teacher Account Has Been Approved!',
      html: `<div style="font-family:Arial,sans-serif;background:#0d0d2b;color:#fff;padding:30px;border-radius:12px;max-width:500px">
        <h2 style="color:#10b981">🎉 Account Approved!</h2>
        <p>Hello <strong>${teacherName}</strong>,</p>
        <p>Your teacher account at <strong>${uniName}</strong> has been approved!</p>
        <p>You can now login to UniConnect. Your classrooms have been auto-assigned.</p></div>`,
    });
  } catch (e) { console.log('Approval email error:', e.message); }
};

module.exports.sendTeacherApprovalEmail = sendTeacherApprovalEmail;

// Helper: auto-create classrooms for a teacher based on their teacherAssignments
const autoCreateClassroomsForTeacher = async (teacher, uniCode, session) => {
  const createdClassrooms = [];
  for (const assignment of (teacher.teacherAssignments || [])) {
    const { year, sections, subjectIds } = assignment;
    const effectiveSections = sections?.length ? sections : ['General'];

    for (const section of effectiveSections) {
      for (const subjectId of (subjectIds || [])) {
        const subject = await Subject.findById(subjectId);
        if (!subject) continue;

        // Find or create classroom
        let classroom = await Classroom.findOne({
          universityCode: uniCode, year, section, subject: subjectId,
          session: session || '', teacher: teacher._id,
        });

        if (!classroom) {
          classroom = await Classroom.create({
            name: `${subject.name} — Y${year}${section !== 'General' ? '-' + section : ''} (${session || 'Current'})`,
            subject: subjectId, teacher: teacher._id,
            year, section, session: session || '', department: teacher.department || '',
            universityCode: uniCode, isActive: true,
          });
        }

        // Auto-enroll matching students
        const studentQuery = { universityCode: uniCode, role: 'student', year, isActive: true };
        if (section !== 'General') studentQuery.section = section;
        const students = await User.find(studentQuery);

        for (const s of students) {
          if (!classroom.students.map(String).includes(String(s._id))) {
            classroom.students.push(s._id);
          }
          await User.findByIdAndUpdate(s._id, { $addToSet: { enrolledClassrooms: classroom._id } });
        }
        await classroom.save();

        // Update teacher's assignedClassrooms
        await User.findByIdAndUpdate(teacher._id, { $addToSet: { assignedClassrooms: classroom._id } });
        createdClassrooms.push(classroom._id);
      }
    }
  }
  return createdClassrooms;
};

module.exports.autoCreateClassroomsForTeacher = autoCreateClassroomsForTeacher;

// GET /api/register/check-uni
router.get('/check-uni', async (req, res) => {
  try {
    const uni = await University.findOne({ code: req.query.code?.toUpperCase() });
    if (!uni) return res.status(404).json({ message: 'University not found. Check the code.' });
    res.json({ name: uni.name, code: uni.code, activeSession: uni.activeSession });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/register/subjects?uniCode=X&year=1
router.get('/subjects', async (req, res) => {
  try {
    const { uniCode, year } = req.query;
    const subjects = await Subject.find({ universityCode: uniCode?.toUpperCase(), year: Number(year) });
    res.json(subjects);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/register/subjects-all?uniCode=X
router.get('/subjects-all', async (req, res) => {
  try {
    const subjects = await Subject.find({ universityCode: req.query.uniCode?.toUpperCase() }).sort({ year: 1, name: 1 });
    res.json(subjects);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/register/teachers?uniCode=X&year=1
router.get('/teachers', async (req, res) => {
  try {
    const { uniCode, year } = req.query;
    const classrooms = await Classroom.find({
      universityCode: uniCode?.toUpperCase(), year: Number(year), isActive: true,
    }).populate('teacher', 'name email department').populate('subject', 'name');
    const teachers = [];
    const seen = new Set();
    for (const c of classrooms) {
      if (c.teacher && !seen.has(String(c.teacher._id))) {
        seen.add(String(c.teacher._id));
        teachers.push({ ...c.teacher.toObject(), subjectName: c.subject?.name });
      }
    }
    res.json(teachers);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/register/send-otp
router.post('/send-otp', async (req, res) => {
  try {
    const { email, universityCode } = req.body;
    const uni = await University.findOne({ code: universityCode?.toUpperCase() });
    if (!uni) return res.status(404).json({ message: 'Invalid university code' });

    const existing = await User.findOne({ email: email.toLowerCase(), universityCode: universityCode.toUpperCase() });
    if (existing && existing.isVerified)
      return res.status(400).json({ message: 'Email already registered. Please login.' });

    const otp = generateOTP();
    const expires = new Date(Date.now() + 10 * 60 * 1000);

    if (existing) {
      existing.otpCode = otp; existing.otpExpires = expires;
      await existing.save({ validateBeforeSave: false });
    } else {
      global.regOtpStore.set(email.toLowerCase(), { otp, expires, universityCode: universityCode.toUpperCase() });
    }

    await sendOTPEmail(email, otp, 'New User');
    res.json({ message: 'OTP sent to your email' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/register/verify-otp
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp, universityCode } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase(), universityCode: universityCode.toUpperCase(), isVerified: false });
    if (existing) {
      if (!existing.otpCode || existing.otpCode !== otp) return res.status(400).json({ message: 'Invalid OTP' });
      if (new Date() > existing.otpExpires) return res.status(400).json({ message: 'OTP expired' });
      existing.otpCode = undefined; existing.otpExpires = undefined;
      await existing.save({ validateBeforeSave: false });
      return res.json({ verified: true });
    }
    const stored = global.regOtpStore.get(email.toLowerCase());
    if (!stored) return res.status(400).json({ message: 'No OTP found. Request a new one.' });
    if (new Date() > stored.expires) { global.regOtpStore.delete(email.toLowerCase()); return res.status(400).json({ message: 'OTP expired' }); }
    if (stored.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });
    global.regOtpStore.delete(email.toLowerCase());
    res.json({ verified: true });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/register/student
router.post('/student', async (req, res) => {
  try {
    const { name, email, password, universityCode, rollNumber, year, section, department, phone, parentEmail, preferredSubjects } = req.body;
    const uni = await University.findOne({ code: universityCode?.toUpperCase() });
    if (!uni) return res.status(404).json({ message: 'Invalid university code' });

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists && exists.isVerified) return res.status(400).json({ message: 'Email already registered' });

    const student = await User.create({
      name, email, password, rollNumber,
      year: Number(year), section: section || 'A', department, phone, parentEmail,
      preferredSubjects: preferredSubjects || [],
      role: 'student', universityCode: universityCode.toUpperCase(),
      isVerified: true, isApproved: true, isActive: true,
      currentSession: uni.activeSession || '',
    });

    // Auto-enroll in matching classrooms (year + section match)
    const classroomQuery = {
      universityCode: universityCode.toUpperCase(),
      year: Number(year),
      isActive: true,
      $or: [
        { section: section || 'A' },
        { section: 'General' },
        { section: '' },
      ],
    };
    const classrooms = await Classroom.find(classroomQuery);
    for (const c of classrooms) {
      if (!c.students.map(String).includes(String(student._id))) {
        c.students.push(student._id); await c.save();
      }
    }
    student.enrolledClassrooms = classrooms.map(c => c._id);
    await student.save({ validateBeforeSave: false });

    res.status(201).json({ message: 'Registration successful! You can now login.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/register/teacher
router.post('/teacher', async (req, res) => {
  try {
    const { name, email, password, universityCode, department, phone, teacherAssignments } = req.body;
    const uni = await University.findOne({ code: universityCode?.toUpperCase() });
    if (!uni) return res.status(404).json({ message: 'Invalid university code' });

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists && exists.isVerified) return res.status(400).json({ message: 'Email already registered' });

    await User.create({
      name, email, password, department, phone,
      teacherAssignments: teacherAssignments || [],
      role: 'teacher', universityCode: universityCode.toUpperCase(),
      isVerified: true, isApproved: false, isActive: true,
    });

    const admin = await User.findOne({ universityCode: universityCode.toUpperCase(), role: 'admin' });
    if (admin) await notifyAdminTeacherRequest(name, email, uni.name, admin.email);

    res.status(201).json({
      message: 'Registration submitted! Admin will review your account. You will receive an email once approved.',
      pending: true,
    });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;