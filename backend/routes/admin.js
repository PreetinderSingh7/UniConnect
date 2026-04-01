const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const University = require('../models/University');
const Classroom = require('../models/Classroom');
const Subject = require('../models/Subject');
const Notification = require('../models/Notification');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Placement = require('../models/Placement');
const Timetable = require('../models/Timetable');
const Message = require('../models/Message');
const { protect, adminOnly } = require('../middleware/auth');
const { generateUniversityCode } = require('../utils/generateCode');
const { sendTeacherApprovalEmail, autoCreateClassroomsForTeacher } = require('./register');

router.use(protect, adminOnly);

// ── STATS ───────────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const code = req.user.universityCode;
    const [students, teachers, classrooms, subjects, pendingTeachers] = await Promise.all([
      User.countDocuments({ universityCode: code, role: 'student', isActive: true }),
      User.countDocuments({ universityCode: code, role: 'teacher', isActive: true, isApproved: true }),
      Classroom.countDocuments({ universityCode: code, isActive: true }),
      Subject.countDocuments({ universityCode: code }),
      User.countDocuments({ universityCode: code, role: 'teacher', isApproved: false }),
    ]);
    res.json({ students, teachers, classrooms, subjects, pendingTeachers });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── STUDENTS ────────────────────────────────────────────────
router.get('/students', async (req, res) => {
  try {
    const { search, year, section, filter } = req.query;
    const code = req.user.universityCode;
    const query = { universityCode: code, role: 'student' };
    if (year) query.year = Number(year);
    if (section) query.section = section;
    if (search) query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { rollNumber: { $regex: search, $options: 'i' } },
    ];

    const students = await User.find(query).select('-password -otpCode -otpExpires').sort({ year: 1, section: 1, name: 1 });
    const result = [];
    for (const s of students) {
      const total = await Attendance.countDocuments({ student: s._id });
      const present = await Attendance.countDocuments({ student: s._id, status: 'present' });
      const attPct = total > 0 ? ((present / total) * 100).toFixed(1) : 'N/A';
      const marksRecs = await Marks.find({ student: s._id });
      const avgMarks = marksRecs.length > 0
        ? (marksRecs.reduce((acc, m) => acc + ((m.st1 + m.st2 + m.st3 + m.endTerm) / 4), 0) / marksRecs.length).toFixed(1)
        : 'N/A';
      if (filter === 'low-attendance' && (attPct === 'N/A' || Number(attPct) >= 75)) continue;
      if (filter === 'low-marks' && (avgMarks === 'N/A' || Number(avgMarks) >= 50)) continue;
      result.push({ ...s.toObject(), attPct, avgMarks });
    }
    res.json(result);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/students/:id/detail', async (req, res) => {
  try {
    const student = await User.findById(req.params.id).select('-password -otpCode').populate('enrolledClassrooms').populate('preferredSubjects', 'name code');
    if (!student) return res.status(404).json({ message: 'Not found' });
    const attendanceBySubject = [];
    for (const c of (student.enrolledClassrooms || [])) {
      if (!c) continue;
      const total = await Attendance.countDocuments({ student: student._id, classroom: c._id });
      const present = await Attendance.countDocuments({ student: student._id, classroom: c._id, status: 'present' });
      attendanceBySubject.push({ classroom: c.name, total, present, pct: total > 0 ? ((present / total) * 100).toFixed(1) : 0 });
    }
    const marks = await Marks.find({ student: student._id }).populate({ path: 'classroom', populate: { path: 'subject', select: 'name' } });
    res.json({ student, attendanceBySubject, marks });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/students', async (req, res) => {
  try {
    const { name, email, password, rollNumber, year, section, department, phone, parentEmail } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: 'Email already registered' });
    const uni = await University.findOne({ code: req.user.universityCode });
    const student = await User.create({
      name, email, password, rollNumber, year: Number(year), section: section || 'A',
      department, phone, parentEmail,
      role: 'student', universityCode: req.user.universityCode,
      isVerified: true, isApproved: true, currentSession: uni?.activeSession || '',
    });
    const classrooms = await Classroom.find({
      universityCode: req.user.universityCode, year: Number(year), isActive: true,
      $or: [{ section: section || 'A' }, { section: 'General' }, { section: '' }],
    });
    for (const c of classrooms) {
      if (!c.students.map(String).includes(String(student._id))) { c.students.push(student._id); await c.save(); }
    }
    student.enrolledClassrooms = classrooms.map(c => c._id);
    await student.save({ validateBeforeSave: false });
    res.status(201).json({ message: 'Student created' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/students/:id', async (req, res) => {
  try {
    const { password, ...data } = req.body;
    if (password) data.password = await bcrypt.hash(password, 12);
    const student = await User.findByIdAndUpdate(req.params.id, data, { new: true }).select('-password');
    res.json(student);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/students/:id/promote', async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student) return res.status(404).json({ message: 'Not found' });
    if (student.year >= 4) return res.status(400).json({ message: 'Already in final year' });
    const newYear = student.year + 1;
    const uni = await University.findOne({ code: req.user.universityCode });
    await Classroom.updateMany({ _id: { $in: student.enrolledClassrooms } }, { $pull: { students: student._id } });
    const newClassrooms = await Classroom.find({
      universityCode: req.user.universityCode, year: newYear, isActive: true,
      $or: [{ section: student.section || 'A' }, { section: 'General' }, { section: '' }],
    });
    for (const c of newClassrooms) {
      if (!c.students.map(String).includes(String(student._id))) { c.students.push(student._id); await c.save(); }
    }
    student.year = newYear;
    student.enrolledClassrooms = newClassrooms.map(c => c._id);
    student.currentSession = uni?.activeSession || student.currentSession;
    await student.save({ validateBeforeSave: false });
    res.json({ message: `Promoted to Year ${newYear}` });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.delete('/students/:id', async (req, res) => {
  try { await User.findByIdAndUpdate(req.params.id, { isActive: false }); res.json({ message: 'Deactivated' }); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

// ── TEACHERS ─────────────────────────────────────────────────
router.get('/teachers', async (req, res) => {
  try {
    const { year, search, pending } = req.query;
    const code = req.user.universityCode;
    const query = { universityCode: code, role: 'teacher' };
    if (pending === 'true') query.isApproved = false;
    let teachers = await User.find(query).select('-password -otpCode').sort({ name: 1 });
    if (search) teachers = teachers.filter(t =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.email.toLowerCase().includes(search.toLowerCase())
    );
    const result = [];
    for (const t of teachers) {
      const classrooms = await Classroom.find({ teacher: t._id, universityCode: code })
        .populate('subject', 'name code').select('name year section session subject students');
      result.push({ ...t.toObject(), classrooms });
    }
    if (year) return res.json(result.filter(t => t.classrooms.some(c => c.year === Number(year))));
    res.json(result);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Approve teacher → auto-create classrooms
router.post('/teachers/:id/approve', async (req, res) => {
  try {
    const teacher = await User.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
    if (!teacher) return res.status(404).json({ message: 'Teacher not found' });

    const uni = await University.findOne({ code: req.user.universityCode });
    // Auto-create classrooms based on teacher's assignments
    if (teacher.teacherAssignments?.length) {
      await autoCreateClassroomsForTeacher(teacher, req.user.universityCode, uni?.activeSession || '');
    }

    try { await sendTeacherApprovalEmail(teacher.email, teacher.name, uni?.name || 'University'); } catch (e) { console.log('Email error:', e.message); }
    res.json({ message: `${teacher.name} approved and classrooms assigned!` });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.delete('/teachers/:id/reject', async (req, res) => {
  try { await User.findByIdAndDelete(req.params.id); res.json({ message: 'Rejected and deleted' }); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/teachers', async (req, res) => {
  try {
    const { name, email, password, department, phone } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: 'Email already registered' });
    await User.create({ name, email, password, department, phone, role: 'teacher', universityCode: req.user.universityCode, isVerified: true, isApproved: true });
    res.status(201).json({ message: 'Teacher created' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Update teacher year assignments
router.put('/teachers/:id/assignments', async (req, res) => {
  try {
    const { teacherAssignments } = req.body;
    const teacher = await User.findByIdAndUpdate(req.params.id, { teacherAssignments }, { new: true });
    const uni = await University.findOne({ code: req.user.universityCode });
    // Recreate classrooms with new assignments
    if (teacherAssignments?.length) {
      await autoCreateClassroomsForTeacher(teacher, req.user.universityCode, uni?.activeSession || '');
    }
    res.json({ message: 'Assignments updated and classrooms synced' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.delete('/teachers/:id', async (req, res) => {
  try { await User.findByIdAndUpdate(req.params.id, { isActive: false }); res.json({ message: 'Deactivated' }); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

// ── SUBJECTS ──────────────────────────────────────────────────
router.get('/subjects', async (req, res) => {
  try {
    const { year } = req.query;
    const q = { universityCode: req.user.universityCode };
    if (year) q.year = Number(year);
    res.json(await Subject.find(q).sort({ year: 1, name: 1 }));
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/subjects', async (req, res) => {
  try { res.status(201).json(await Subject.create({ ...req.body, universityCode: req.user.universityCode })); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

router.delete('/subjects/:id', async (req, res) => {
  try { await Subject.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' }); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

// ── CLASSROOMS ───────────────────────────────────────────────
router.get('/classrooms', async (req, res) => {
  try {
    const { year, section } = req.query;
    const q = { universityCode: req.user.universityCode };
    if (year) q.year = Number(year);
    if (section) q.section = section;
    const classrooms = await Classroom.find(q)
      .populate('subject', 'name code')
      .populate('teacher', 'name email')
      .populate('students', 'name rollNumber section')
      .sort({ year: 1, section: 1 });
    res.json(classrooms);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/classrooms', async (req, res) => {
  try {
    const { subjectId, teacherId, year, section, session, department } = req.body;
    const subject = await Subject.findById(subjectId);
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    const classroom = await Classroom.create({
      name: `${subject.name} — Y${year}${section && section !== 'General' ? '-' + section : ''} (${session || 'Current'})`,
      subject: subjectId, teacher: teacherId || null,
      year: Number(year), section: section || 'General', session: session || '', department,
      universityCode: req.user.universityCode,
    });

    if (teacherId) await User.findByIdAndUpdate(teacherId, { $addToSet: { assignedClassrooms: classroom._id } });

    const studentQuery = { universityCode: req.user.universityCode, role: 'student', year: Number(year), isActive: true };
    if (section && section !== 'General') studentQuery.section = section;
    const students = await User.find(studentQuery);
    classroom.students = students.map(s => s._id);
    await classroom.save();
    for (const s of students) await User.findByIdAndUpdate(s._id, { $addToSet: { enrolledClassrooms: classroom._id } });

    res.status(201).json(classroom);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Manually add student to classroom
router.post('/classrooms/:id/add-student', async (req, res) => {
  try {
    const { studentId } = req.body;
    const classroom = await Classroom.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Classroom not found' });
    if (!classroom.students.map(String).includes(studentId)) {
      classroom.students.push(studentId); await classroom.save();
      await User.findByIdAndUpdate(studentId, { $addToSet: { enrolledClassrooms: classroom._id } });
    }
    res.json({ message: 'Student added to classroom' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Remove student from classroom
router.delete('/classrooms/:id/remove-student/:studentId', async (req, res) => {
  try {
    await Classroom.findByIdAndUpdate(req.params.id, { $pull: { students: req.params.studentId } });
    await User.findByIdAndUpdate(req.params.studentId, { $pull: { enrolledClassrooms: req.params.id } });
    res.json({ message: 'Removed' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/classrooms/:id/assign-teacher', async (req, res) => {
  try {
    const { teacherId } = req.body;
    await Classroom.findByIdAndUpdate(req.params.id, { teacher: teacherId });
    await User.findByIdAndUpdate(teacherId, { $addToSet: { assignedClassrooms: req.params.id } });
    res.json({ message: 'Teacher assigned' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── GROUP CHATS (admin can view all) ─────────────────────────
router.get('/group-chats', async (req, res) => {
  try {
    const classrooms = await Classroom.find({ universityCode: req.user.universityCode, isActive: true })
      .populate('subject', 'name')
      .populate('teacher', 'name')
      .sort({ year: 1, section: 1 });

    const result = await Promise.all(classrooms.map(async c => {
      const msgCount = await Message.countDocuments({ classroom: c._id });
      const lastMsg = await Message.findOne({ classroom: c._id }).sort('-createdAt').populate('sender', 'name');
      return { ...c.toObject(), msgCount, lastMsg };
    }));
    res.json(result);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/group-chats/:classroomId/messages', async (req, res) => {
  try {
    const messages = await Message.find({ classroom: req.params.classroomId })
      .populate('sender', 'name role avatar')
      .sort('createdAt')
      .limit(200);
    res.json(messages);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── ATTENDANCE (admin view) ───────────────────────────────────
router.get('/attendance', async (req, res) => {
  try {
    const { year, section, date } = req.query;
    const classroomQuery = { universityCode: req.user.universityCode, isActive: true };
    if (year) classroomQuery.year = Number(year);
    if (section) classroomQuery.section = section;
    const classrooms = await Classroom.find(classroomQuery).populate('subject', 'name').populate('teacher', 'name');

    const result = await Promise.all(classrooms.map(async c => {
      const studentIds = c.students || [];
      const students = await User.find({ _id: { $in: studentIds } }).select('name rollNumber section');
      const totalPerStudent = await Promise.all(students.map(async s => {
        const total = await Attendance.countDocuments({ student: s._id, classroom: c._id });
        const present = await Attendance.countDocuments({ student: s._id, classroom: c._id, status: 'present' });
        return { student: s, total, present, pct: total > 0 ? ((present / total) * 100).toFixed(1) : 0 };
      }));
      return { classroom: c, students: totalPerStudent };
    }));
    res.json(result);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── NOTIFICATIONS ─────────────────────────────────────────────
router.get('/notifications', async (req, res) => {
  try { res.json(await Notification.find({ universityCode: req.user.universityCode }).sort('-createdAt').limit(20)); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/notifications', async (req, res) => {
  try { res.status(201).json(await Notification.create({ ...req.body, universityCode: req.user.universityCode, createdBy: req.user._id })); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

// ── PLACEMENTS ────────────────────────────────────────────────
router.get('/placements', async (req, res) => {
  try { res.json(await Placement.find({ universityCode: req.user.universityCode }).sort('-createdAt')); }
  catch (e) { res.status(500).json({ message: e.message }); }
});
router.post('/placements', async (req, res) => {
  try { res.status(201).json(await Placement.create({ ...req.body, universityCode: req.user.universityCode, postedBy: req.user._id })); }
  catch (e) { res.status(500).json({ message: e.message }); }
});
router.put('/placements/:id', async (req, res) => {
  try { res.json(await Placement.findByIdAndUpdate(req.params.id, req.body, { new: true })); }
  catch (e) { res.status(500).json({ message: e.message }); }
});
router.delete('/placements/:id', async (req, res) => {
  try { await Placement.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' }); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

// ── TIMETABLES ────────────────────────────────────────────────
router.get('/timetables', async (req, res) => {
  try {
    const q = { universityCode: req.user.universityCode };
    if (req.query.year) q.year = Number(req.query.year);
    res.json(await Timetable.find(q).sort({ year: 1 }));
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.post('/timetables', async (req, res) => {
  try {
    const { year, department, session, slots } = req.body;
    const existing = await Timetable.findOne({ universityCode: req.user.universityCode, year: Number(year), department: department || '', session });
    if (existing) { existing.slots = slots; await existing.save(); return res.json(existing); }
    res.status(201).json(await Timetable.create({ universityCode: req.user.universityCode, year: Number(year), department: department || '', session, slots }));
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.delete('/timetables/:id', async (req, res) => {
  try { await Timetable.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' }); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

// ── UNIVERSITIES ──────────────────────────────────────────────
router.get('/university', async (req, res) => {
  try { res.json(await University.findOne({ code: req.user.universityCode })); }
  catch (e) { res.status(500).json({ message: e.message }); }
});
router.put('/university/session', async (req, res) => {
  try {
    const { session } = req.body;
    await University.findOneAndUpdate({ code: req.user.universityCode }, { activeSession: session });
    await User.updateMany({ universityCode: req.user.universityCode, role: 'student', isActive: true }, { currentSession: session });
    res.json({ message: 'Session updated' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.get('/universities', async (req, res) => {
  try { res.json(await University.find().sort('-createdAt')); }
  catch (e) { res.status(500).json({ message: e.message }); }
});
router.post('/universities', async (req, res) => {
  try {
    const { name, address, email, phone, adminName, adminEmail, adminPassword, customCode } = req.body;
    if (!customCode || customCode.trim().length < 4) return res.status(400).json({ message: 'University code must be at least 4 characters' });
    const code = customCode.toUpperCase().replace(/\s+/g, '-');
    if (await University.findOne({ code })) return res.status(400).json({ message: `Code "${code}" already taken` });
    if (await User.findOne({ email: adminEmail.toLowerCase() })) return res.status(400).json({ message: 'Admin email already in use' });
    const university = await University.create({ name, code, address, email, phone, activeSession: '2024-2025' });
    await User.create({ name: adminName, email: adminEmail, password: adminPassword, role: 'admin', universityCode: code, isVerified: true, isApproved: true, isActive: true });
    res.status(201).json({ message: 'University created!', universityCode: code, adminEmail, universityName: name });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;