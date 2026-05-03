const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Classroom = require('../models/Classroom');
const Assignment = require('../models/Assignment');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Timetable = require('../models/Timetable');
const { protect, teacherOnly } = require('../middleware/auth');

router.use(protect, teacherOnly);

// Dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const classrooms = await Classroom.find({ teacher: req.user._id, isActive: true })
      .populate('subject', 'name code')
      .populate('students', '_id name rollNumber')
      .sort({ year: 1, section: 1 });

    const totalStudents = classrooms.reduce((a, c) => a + (c.students?.length || 0), 0);
    const assignments = await Assignment.find({ teacher: req.user._id })
      .populate('classroom', 'name year section')
      .sort('-createdAt').limit(5);

    const byYear = { 1: [], 2: [], 3: [], 4: [] };
    for (const c of classrooms) { if (byYear[c.year]) byYear[c.year].push(c); }

    res.json({ classrooms: classrooms.length, totalStudents, assignments, classroomList: classrooms, byYear });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Get teacher's classrooms (with search/year/section filter)
router.get('/classrooms', async (req, res) => {
  try {
    const { search, year, section } = req.query;
    let classrooms = await Classroom.find({ teacher: req.user._id, isActive: true })
      .populate('subject', 'name code')
      .populate('students', 'name rollNumber email year section avatar')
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

// Classroom attendance summary
router.get('/classrooms/:id/attendance-summary', async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: 'Not found' });

    let studentIds = classroom.students || [];
    if (!studentIds.length) {
      const fallback = await User.find({ enrolledClassrooms: classroom._id, isActive: true });
      studentIds = fallback.map(s => s._id);
    }

    const students = await User.find({ _id: { $in: studentIds } }).select('name rollNumber section year avatar');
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
      .populate('classroom', 'name year section subject')
      .sort('-createdAt');
    res.json(assignments);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/assignments', async (req, res) => {
  try {
    const assignment = await Assignment.create({
      ...req.body,
      teacher: req.user._id,
      universityCode: req.user.universityCode,
    });
    res.status(201).json(assignment);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/assignments/:id', async (req, res) => {
  try {
    const assignment = await Assignment.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(assignment);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.delete('/assignments/:id', async (req, res) => {
  try {
    await Assignment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── Auto-attendance: get current timetable slot + pre-fill attendance ──
router.get('/current-class', async (req, res) => {
  try {
    const now = new Date();
    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const todayName = days[now.getDay()];
    const currentTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

    // Find timetable with matching slot
    const timetables = await Timetable.find({ universityCode: req.user.universityCode });
    let matchedSlot = null;
    let matchedTT = null;

    for (const tt of timetables) {
      for (const slot of tt.slots) {
        if (slot.day === todayName &&
            currentTime >= slot.startTime &&
            currentTime <= slot.endTime &&
            slot.teacherName) {
          const nameMatch =
            slot.teacherName.toLowerCase().includes(req.user.name.toLowerCase().split(' ')[0]) ||
            req.user.name.toLowerCase().includes(slot.teacherName.toLowerCase().split(' ')[0]);
          if (nameMatch) { matchedSlot = slot; matchedTT = tt; break; }
        }
      }
      if (matchedSlot) break;
    }

    if (!matchedSlot) {
      return res.json({ hasClass: false, message: 'No class scheduled right now' });
    }

    // Find classroom
    const classroom = await Classroom.findOne({
      universityCode: req.user.universityCode,
      teacher: req.user._id,
      year: matchedTT.year,
      isActive: true,
    }).populate('students', 'name rollNumber avatar year section')
      .populate('subject', 'name');

    if (!classroom) {
      return res.json({ hasClass: true, slot: matchedSlot, classroom: null, message: 'Timetable slot found but no matching classroom' });
    }

    res.json({
      hasClass: true,
      slot: matchedSlot,
      timetable: matchedTT,
      classroom,
      currentTime,
      today: todayName,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;