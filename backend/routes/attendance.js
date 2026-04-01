const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Classroom = require('../models/Classroom');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const teacherHasAccess = (user, classroom) => {
  if (user.role === 'admin' || user.role === 'superadmin') return true;
  return String(classroom.teacher) === String(user._id) ||
    (user.assignedClassrooms || []).some(id => String(id) === String(classroom._id));
};

// GET /api/attendance/:classroomId?date=YYYY-MM-DD
router.get('/:classroomId', protect, async (req, res) => {
  try {
    const { date } = req.query;
    const query = { classroom: req.params.classroomId };
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const end = new Date(d); end.setHours(23, 59, 59, 999);
      query.date = { $gte: d, $lte: end };
    }
    const records = await Attendance.find(query).populate('student', 'name rollNumber section year');
    res.json(records);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST /api/attendance/:classroomId — batch save { date, records: [{studentId, status}] }
router.post('/:classroomId', protect, async (req, res) => {
  try {
    const { classroomId } = req.params;
    const { date, records } = req.body;

    if (!date || !records || !Array.isArray(records)) {
      return res.status(400).json({ message: 'date and records[] are required' });
    }

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) return res.status(404).json({ message: 'Classroom not found' });
    if (!teacherHasAccess(req.user, classroom)) {
      return res.status(403).json({ message: 'Not authorized for this classroom' });
    }

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    // Use sequential saves to avoid the old compound index conflict
    const results = [];
    for (const r of records) {
      if (!r.studentId) continue;
      try {
        const saved = await Attendance.findOneAndUpdate(
          {
            classroom: classroomId,
            student: r.studentId,
            date: attendanceDate,
          },
          {
            $set: {
              status: r.status || 'absent',
              markedBy: req.user._id,
              universityCode: classroom.universityCode,
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        results.push(saved);
      } catch (innerErr) {
        console.error(`Attendance save error for student ${r.studentId}:`, innerErr.message);
        // Continue saving others even if one fails
      }
    }

    res.json({ message: 'Attendance saved successfully', count: results.length });
  } catch (e) {
    console.error('Attendance batch error:', e.message);
    res.status(500).json({ message: 'Failed to save: ' + e.message });
  }
});

// GET /api/attendance/:classroomId/summary
router.get('/:classroomId/summary', protect, async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.classroomId);
    if (!classroom) return res.status(404).json({ message: 'Not found' });

    let studentIds = (classroom.students || []);
    if (!studentIds.length) {
      const fallback = await User.find({ enrolledClassrooms: classroom._id, isActive: true });
      studentIds = fallback.map(s => s._id);
      if (fallback.length) {
        classroom.students = fallback.map(s => s._id);
        await classroom.save();
      }
    }
    // Also try year+section match
    if (!studentIds.length) {
      const byYearSection = await User.find({
        universityCode: classroom.universityCode, role: 'student',
        year: classroom.year,
        ...(classroom.section && classroom.section !== 'General' ? { section: classroom.section } : {}),
        isActive: true,
      });
      studentIds = byYearSection.map(s => s._id);
    }

    const students = await User.find({ _id: { $in: studentIds } }).select('name rollNumber section year');
    const summary = await Promise.all(students.map(async s => {
      const total = await Attendance.countDocuments({ student: s._id, classroom: req.params.classroomId });
      const present = await Attendance.countDocuments({ student: s._id, classroom: req.params.classroomId, status: 'present' });
      return { student: s, total, present, percentage: total > 0 ? ((present / total) * 100).toFixed(1) : 0 };
    }));
    res.json(summary);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;