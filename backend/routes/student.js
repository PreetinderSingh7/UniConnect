const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Classroom = require('../models/Classroom');
const Attendance = require('../models/Attendance');
const Assignment = require('../models/Assignment');
const Marks = require('../models/Marks');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/dashboard', async (req, res) => {
  try {
    const student = await User.findById(req.user._id).populate('enrolledClassrooms');
    const classroomIds = student.enrolledClassrooms.map(c => c._id);

    const totalClasses = await Attendance.countDocuments({ student: req.user._id });
    const presentClasses = await Attendance.countDocuments({ student: req.user._id, status: 'present' });
    const attendancePercent = totalClasses > 0 ? ((presentClasses / totalClasses) * 100).toFixed(1) : 0;

    const assignments = await Assignment.find({ classroom: { $in: classroomIds } }).sort('-createdAt').limit(5).populate('classroom', 'name');
    const notifications = await Notification.find({
      universityCode: req.user.universityCode,
      $or: [{ targetRole: 'all' }, { targetRole: 'student' }],
    }).sort('-createdAt').limit(5);

    res.json({
      classrooms: student.enrolledClassrooms.length,
      attendancePercent,
      assignments,
      notifications,
      student: { name: student.name, year: student.year, department: student.department, rollNumber: student.rollNumber },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/classrooms', async (req, res) => {
  try {
    const student = await User.findById(req.user._id);
    const classrooms = await Classroom.find({ _id: { $in: student.enrolledClassrooms } })
      .populate('subject', 'name code')
      .populate('teacher', 'name email');
    res.json(classrooms);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/attendance', async (req, res) => {
  try {
    const student = await User.findById(req.user._id);
    const classroomIds = student.enrolledClassrooms;
    const results = [];
    for (const cid of classroomIds) {
      const classroom = await Classroom.findById(cid).populate('subject', 'name');
      if (!classroom) continue;
      const total = await Attendance.countDocuments({ student: req.user._id, classroom: cid });
      const present = await Attendance.countDocuments({ student: req.user._id, classroom: cid, status: 'present' });
      results.push({
        classroom: { id: cid, name: classroom.name, subject: classroom.subject },
        total, present,
        percentage: total > 0 ? ((present / total) * 100).toFixed(1) : 0,
      });
    }
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/marks', async (req, res) => {
  try {
    const marks = await Marks.find({ student: req.user._id })
      .populate({ path: 'classroom', populate: { path: 'subject', select: 'name code' } });
    res.json(marks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/notifications', async (req, res) => {
  try {
    const notifs = await Notification.find({
      universityCode: req.user.universityCode,
      $or: [{ targetRole: 'all' }, { targetRole: 'student' }],
    }).sort('-createdAt').limit(20);
    res.json(notifs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;