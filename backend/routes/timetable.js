const express = require('express');
const router = express.Router();
const Timetable = require('../models/Timetable');
const Classroom = require('../models/Classroom');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

router.use(protect);

// GET timetable — students get their own year's automatically
router.get('/', async (req, res) => {
  try {
    const { year, department, session } = req.query;
    const q = { universityCode: req.user.universityCode };

    // ── FIX: students automatically get their year's timetable
    if (req.user.role === 'student') {
      q.year = req.user.year;
      if (req.user.department) q.department = req.user.department;
    } else {
      if (year) q.year = Number(year);
      if (department) q.department = department;
    }
    if (session) q.session = session;

    const timetables = await Timetable.find(q);
    res.json(timetables);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── GET current slot for teacher (used by TeacherDashboard)
router.get('/current-slot', async (req, res) => {
  try {
    const now = new Date();
    const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const todayName = DAYS[now.getDay()];
    const currentTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

    const user = req.user;
    if (user.role === 'teacher') {
      const timetables = await Timetable.find({ universityCode: user.universityCode });
      let matchedSlot = null, matchedTT = null;

      for (const tt of timetables) {
        for (const slot of tt.slots) {
          if (slot.day === todayName && slot.teacherName) {
            const nameMatch =
              slot.teacherName.toLowerCase().includes(user.name.toLowerCase().split(' ')[0]) ||
              user.name.toLowerCase().includes(slot.teacherName.toLowerCase().split(' ')[0]);
            if (nameMatch && currentTime >= slot.startTime && currentTime <= slot.endTime) {
              matchedSlot = slot; matchedTT = tt; break;
            }
          }
        }
        if (matchedSlot) break;
      }

      if (!matchedSlot) return res.json({ currentSlot: null, message: 'No class right now' });

      const classroom = await Classroom.findOne({
        universityCode: user.universityCode,
        teacher: user._id,
        year: matchedTT.year,
        isActive: true,
      }).populate('subject', 'name').populate('students', '_id name rollNumber');

      return res.json({ currentSlot: matchedSlot, timetable: matchedTT, classroom, currentTime, today: todayName });
    }

    res.json({ currentSlot: null });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── GET all upcoming classes for a teacher (for timetable-based attendance list)
router.get('/teacher-schedule', async (req, res) => {
  try {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Teacher access only' });
    }
    const timetables = await Timetable.find({ universityCode: req.user.universityCode });
    const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const today = new Date();
    const schedule = [];

    for (const tt of timetables) {
      for (const slot of tt.slots) {
        if (!slot.teacherName) continue;
        const nameMatch =
          slot.teacherName.toLowerCase().includes(req.user.name.toLowerCase().split(' ')[0]) ||
          req.user.name.toLowerCase().includes(slot.teacherName.toLowerCase().split(' ')[0]);
        if (!nameMatch) continue;

        // Find matching classroom
        const classroom = await Classroom.findOne({
          universityCode: req.user.universityCode,
          teacher: req.user._id,
          year: tt.year,
          isActive: true,
        }).populate('subject', 'name code').select('_id name subject year section');

        schedule.push({
          day: slot.day,
          startTime: slot.startTime,
          endTime: slot.endTime,
          subject: slot.subject,
          room: slot.room,
          year: tt.year,
          department: tt.department,
          session: tt.session,
          classroom: classroom || null,
          timetableId: tt._id,
        });
      }
    }

    // Sort by day order
    const dayOrder = { Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6 };
    schedule.sort((a, b) => (dayOrder[a.day] - dayOrder[b.day]) || a.startTime.localeCompare(b.startTime));

    res.json(schedule);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;