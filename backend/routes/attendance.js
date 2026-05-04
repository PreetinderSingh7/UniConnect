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

// GET attendance for a classroom/date — sorted by roll number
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
    const records = await Attendance.find(query)
      .populate('student', 'name rollNumber section year avatar')
      .sort({ 'student.rollNumber': 1 });

    // Sort by roll number after population
    records.sort((a, b) => {
      const ra = a.student?.rollNumber || '';
      const rb = b.student?.rollNumber || '';
      return ra.localeCompare(rb, undefined, { numeric: true });
    });

    res.json(records);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST batch attendance with time recording
router.post('/:classroomId', protect, async (req, res) => {
  try {
    const { classroomId } = req.params;
    const { date, records, classStartTime, classEndTime, timetableSlot } = req.body;

    if (!date || !records || !Array.isArray(records)) {
      return res.status(400).json({ message: 'date and records[] required' });
    }

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) return res.status(404).json({ message: 'Classroom not found' });
    if (!teacherHasAccess(req.user, classroom)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    const results = [];
    for (const r of records) {
      if (!r.studentId) continue;
      try {
        const updateData = {
          $set: {
            status: r.status || 'absent',
            markedBy: req.user._id,
            universityCode: classroom.universityCode,
            markedAt: new Date(),
          },
        };
        // Store timetable slot info if provided
        if (classStartTime) updateData.$set.classStartTime = classStartTime;
        if (classEndTime) updateData.$set.classEndTime = classEndTime;
        if (timetableSlot) updateData.$set.timetableSlot = timetableSlot;

        const saved = await Attendance.findOneAndUpdate(
          { classroom: classroomId, student: r.studentId, date: attendanceDate },
          updateData,
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        results.push(saved);
      } catch (err) { console.error(`Attendance error for ${r.studentId}:`, err.message); }
    }

    res.json({ message: `Attendance saved for ${results.length} students`, count: results.length, markedAt: new Date().toISOString() });
  } catch (e) { console.error('Attendance error:', e); res.status(500).json({ message: e.message }); }
});

// GET summary — sorted by roll number
router.get('/:classroomId/summary', protect, async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.classroomId);
    if (!classroom) return res.status(404).json({ message: 'Not found' });

    let studentIds = classroom.students || [];
    if (!studentIds.length) {
      const fallback = await User.find({ enrolledClassrooms: classroom._id, isActive: true });
      studentIds = fallback.map(s => s._id);
      if (fallback.length) { classroom.students = fallback.map(s => s._id); await classroom.save(); }
    }
    if (!studentIds.length) {
      const byYS = await User.find({
        universityCode: classroom.universityCode, role: 'student', year: classroom.year,
        ...(classroom.section && classroom.section !== 'General' ? { section: classroom.section } : {}), isActive: true,
      });
      studentIds = byYS.map(s => s._id);
    }

    // Sort students by roll number
    const students = await User.find({ _id: { $in: studentIds } })
      .select('name rollNumber section year avatar');
    students.sort((a, b) => (a.rollNumber || '').localeCompare(b.rollNumber || '', undefined, { numeric: true }));

    const summary = await Promise.all(students.map(async s => {
      const total = await Attendance.countDocuments({ student: s._id, classroom: req.params.classroomId });
      const present = await Attendance.countDocuments({ student: s._id, classroom: req.params.classroomId, status: 'present' });
      const late = await Attendance.countDocuments({ student: s._id, classroom: req.params.classroomId, status: 'late' });
      return { student: s, total, present, late, absent: total - present - late, percentage: total > 0 ? ((present / total) * 100).toFixed(1) : 0 };
    }));
    res.json(summary);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;