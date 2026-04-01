const express = require('express');
const router = express.Router();
const Marks = require('../models/Marks');
const Classroom = require('../models/Classroom');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// GET /api/marks/:classroomId
router.get('/:classroomId', protect, async (req, res) => {
  try {
    if (req.params.classroomId === 'student') {
      // Handle /api/marks/student/me route collision
      return res.status(400).json({ message: 'Use /api/marks/student/me' });
    }

    const classroom = await Classroom.findById(req.params.classroomId).populate('subject', 'name code');
    if (!classroom) return res.status(404).json({ message: 'Classroom not found' });

    // Step 1: Try classroom.students array
    let studentIds = (classroom.students || []).map(id => String(id));

    // Step 2: Fallback — find users whose enrolledClassrooms includes this
    if (!studentIds.length) {
      const byEnrolled = await User.find({ enrolledClassrooms: classroom._id, isActive: true });
      studentIds = byEnrolled.map(s => String(s._id));
      if (byEnrolled.length) {
        classroom.students = byEnrolled.map(s => s._id);
        await classroom.save();
        console.log(`[marks] Synced ${byEnrolled.length} students into classroom ${classroom._id}`);
      }
    }

    // Step 3: Fallback — find by year + section
    if (!studentIds.length) {
      const sectionQuery = {
        universityCode: classroom.universityCode,
        role: 'student',
        year: classroom.year,
        isActive: true,
      };
      if (classroom.section && classroom.section !== 'General') {
        sectionQuery.section = classroom.section;
      }
      const byYearSection = await User.find(sectionQuery);
      studentIds = byYearSection.map(s => String(s._id));
      console.log(`[marks] Year+Section fallback found ${byYearSection.length} students`);
    }

    if (!studentIds.length) {
      return res.json({ students: [], classroom, message: 'No students enrolled in this classroom yet' });
    }

    const students = await User.find({ _id: { $in: studentIds }, isActive: true })
      .select('name rollNumber section year email');

    const marksRecords = await Marks.find({ classroom: req.params.classroomId });

    const result = students.map(s => {
      const m = marksRecords.find(mk => String(mk.student) === String(s._id));
      return {
        student: s,
        marks: m
          ? { st1: m.st1, st2: m.st2, st3: m.st3, endTerm: m.endTerm, _id: m._id }
          : { st1: 0, st2: 0, st3: 0, endTerm: 0 },
      };
    });

    res.json({ students: result, classroom });
  } catch (e) {
    console.error('[marks] Error:', e.message);
    res.status(500).json({ message: e.message });
  }
});

// PUT /api/marks/:classroomId/student/:studentId
router.put('/:classroomId/student/:studentId', protect, async (req, res) => {
  try {
    const { st1, st2, st3, endTerm } = req.body;
    const classroom = await Classroom.findById(req.params.classroomId);
    if (!classroom) return res.status(404).json({ message: 'Classroom not found' });

    const marks = await Marks.findOneAndUpdate(
      { classroom: req.params.classroomId, student: req.params.studentId },
      {
        $set: {
          st1: Number(st1) || 0,
          st2: Number(st2) || 0,
          st3: Number(st3) || 0,
          endTerm: Number(endTerm) || 0,
          universityCode: classroom.universityCode,
        },
      },
      { upsert: true, new: true }
    );
    res.json(marks);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET /api/marks/student/me
router.get('/student/me', protect, async (req, res) => {
  try {
    const records = await Marks.find({ student: req.user._id })
      .populate({ path: 'classroom', populate: { path: 'subject', select: 'name code' } });
    res.json(records);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;