const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Classroom = require('../models/Classroom');
const Assignment = require('../models/Assignment');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Message = require('../models/Message');
const { protect, teacherOnly } = require('../middleware/auth');

router.use(protect, teacherOnly);

// Dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const classrooms = await Classroom.find({ teacher: req.user._id, isActive: true })
      .populate('subject', 'name code')
      .populate('students', '_id')
      .sort({ year: 1, section: 1 });
    const totalStudents = classrooms.reduce((a, c) => a + c.students.length, 0);
    const assignments = await Assignment.find({ teacher: req.user._id }).sort('-createdAt').limit(5);
    const byYear = { 1: [], 2: [], 3: [], 4: [] };
    for (const c of classrooms) { if (byYear[c.year]) byYear[c.year].push(c); }
    res.json({ classrooms: classrooms.length, totalStudents, assignments, classroomList: classrooms, byYear });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Get teacher's classrooms
router.get('/classrooms', async (req, res) => {
  try {
    const { search, year, section } = req.query;
    let classrooms = await Classroom.find({ teacher: req.user._id, isActive: true })
      .populate('subject', 'name code')
      .populate('students', 'name rollNumber email year section')
      .sort({ year: 1, section: 1 });

    if (year) classrooms = classrooms.filter(c => c.year === Number(year));
    if (section) classrooms = classrooms.filter(c => c.section === section);
    if (search) classrooms = classrooms.filter(c =>
      c.subject?.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.section?.toLowerCase().includes(search.toLowerCase())
    );
    res.json(classrooms);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Classroom-level attendance stats
router.get('/classrooms/:id/attendance-summary', async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Not found' });

    let studentIds = classroom.students || [];
    if (!studentIds.length) {
      const fallback = await User.find({ enrolledClassrooms: classroom._id, isActive: true });
      studentIds = fallback.map(s => s._id);
    }

    const students = await User.find({ _id: { $in: studentIds } }).select('name rollNumber section year');
    const summary = await Promise.all(students.map(async s => {
      const total = await Attendance.countDocuments({ student: s._id, classroom: req.params.id });
      const present = await Attendance.countDocuments({ student: s._id, classroom: req.params.id, status: 'present' });
      return { student: s, total, present, percentage: total > 0 ? ((present / total) * 100).toFixed(1) : 0 };
    }));
    res.json(summary);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Assignments
router.get('/assignments', async (req, res) => {
  try {
    const assignments = await Assignment.find({ teacher: req.user._id })
      .populate('classroom', 'name year section')
      .sort('-createdAt');
    res.json(assignments);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/assignments', async (req, res) => {
  try {
    const assignment = await Assignment.create({ ...req.body, teacher: req.user._id, universityCode: req.user.universityCode });
    res.status(201).json(assignment);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.delete('/assignments/:id', async (req, res) => {
  try { await Assignment.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' }); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

// Student classrooms (for marks view)
router.get('/classrooms', async (req, res) => {
  try {
    const classrooms = await Classroom.find({ teacher: req.user._id, isActive: true })
      .populate('subject', 'name code')
      .sort({ year: 1 });
    res.json(classrooms);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;