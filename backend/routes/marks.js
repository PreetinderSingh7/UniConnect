const express = require('express');
const router = express.Router();
const Marks = require('../models/Marks');
const Classroom = require('../models/Classroom');
const User = require('../models/User');
const { protect, teacherOnly } = require('../middleware/auth');

// ── CRITICAL: /student/me MUST be before /:classroomId ──
router.get('/student/me', protect, async (req, res) => {
  try {
    const marks = await Marks.find({
      student: req.user._id,
      universityCode: req.user.universityCode,
    }).populate({
      path: 'classroom',
      populate: [
        { path: 'subject', select: 'name code' },
        { path: 'teacher', select: 'name' }
      ]
    });
    res.json(marks);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── GET marks for a classroom (teacher/admin sees all, student sees own) ──
router.get('/:classroomId', protect, async (req, res) => {
  try {
    const { classroomId } = req.params;

    const classroom = await Classroom.findById(classroomId)
      .populate('subject', 'name code');

    if (!classroom) return res.status(404).json({ message: 'Classroom not found' });

    const userId = String(req.user._id);
    const isTeacher = String(classroom.teacher) === userId;
    const isAdmin = req.user.role === 'admin';
    const isStudent = req.user.role === 'student';

    if (!isTeacher && !isAdmin && !isStudent) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Student: only their own marks
    if (isStudent) {
      const marks = await Marks.find({
        classroom: classroomId,
        student: req.user._id,
        universityCode: req.user.universityCode,
      }).populate('student', 'name rollNumber avatar');
      return res.json(marks);
    }

    // Teacher/Admin: get ALL students for this classroom with 3-level fallback
    let students = [];

    // Level 1: classroom.students field (repopulate fresh)
    const freshClassroom = await Classroom.findById(classroomId)
      .populate('students', 'name rollNumber email year section avatar');

    if (freshClassroom.students && freshClassroom.students.length > 0) {
      students = freshClassroom.students;
    }

    // Level 2: enrolledClassrooms field
    if (students.length === 0) {
      students = await User.find({
        enrolledClassrooms: classroomId,
        role: 'student',
        universityCode: req.user.universityCode,
        isActive: true,
      }).select('name rollNumber email year section avatar');
    }

    // Level 3: year + section match
    if (students.length === 0) {
      const q = {
        role: 'student',
        universityCode: req.user.universityCode,
        year: classroom.year,
        isActive: true,
      };
      if (classroom.section && classroom.section !== 'General') q.section = classroom.section;
      students = await User.find(q).select('name rollNumber email year section avatar');
    }

    // If we found students via fallback, update classroom
    if (students.length > 0 && (!freshClassroom.students || freshClassroom.students.length === 0)) {
      await Classroom.findByIdAndUpdate(classroomId, {
        $set: { students: students.map(s => s._id) }
      });
      // Also update each student's enrolledClassrooms
      for (const s of students) {
        await User.findByIdAndUpdate(s._id, {
          $addToSet: { enrolledClassrooms: classroomId }
        });
      }
    }

    // Build result merging existing marks + empty rows
    const existingMarks = await Marks.find({
      classroom: classroomId,
      universityCode: req.user.universityCode,
    }).populate('student', 'name rollNumber email year section avatar');

    const marksMap = {};
    for (const m of existingMarks) {
      const sid = String(m.student?._id || m.student);
      marksMap[sid] = m;
    }

    const result = [];
    for (const student of students) {
      const sid = String(student._id);
      if (marksMap[sid]) {
        result.push(marksMap[sid]);
      } else {
        // Return synthetic empty row — do NOT save to DB yet
        result.push({
          _id: null,
          classroom: classroomId,
          student: student,
          st1: null,
          st2: null,
          st3: null,
          endTerm: null,
          universityCode: req.user.universityCode,
        });
      }
    }

    res.json(result);
  } catch (e) {
    console.error('Marks GET error:', e.message, e.stack);
    res.status(500).json({ message: e.message });
  }
});

// ── PUT marks for a specific student ──
router.put('/:classroomId/student/:studentId', protect, teacherOnly, async (req, res) => {
  try {
    const { classroomId, studentId } = req.params;
    const { st1, st2, st3, endTerm } = req.body;

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) return res.status(404).json({ message: 'Classroom not found' });

    const isTeacher = String(classroom.teacher) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';
    if (!isTeacher && !isAdmin) return res.status(403).json({ message: 'Not authorized' });

    const updateData = {
      classroom: classroomId,
      student: studentId,
      universityCode: req.user.universityCode,
    };
    if (st1 !== undefined && st1 !== '') updateData.st1 = Number(st1);
    if (st2 !== undefined && st2 !== '') updateData.st2 = Number(st2);
    if (st3 !== undefined && st3 !== '') updateData.st3 = Number(st3);
    if (endTerm !== undefined && endTerm !== '') updateData.endTerm = Number(endTerm);

    const marks = await Marks.findOneAndUpdate(
      { classroom: classroomId, student: studentId, universityCode: req.user.universityCode },
      updateData,
      { upsert: true, new: true }
    ).populate('student', 'name rollNumber email avatar');

    res.json(marks);
  } catch (e) {
    console.error('Marks PUT error:', e.message);
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;