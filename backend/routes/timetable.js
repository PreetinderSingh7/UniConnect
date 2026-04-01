const express = require('express');
const router = express.Router();
const Timetable = require('../models/Timetable');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', async (req, res) => {
  try {
    const { year, department, session } = req.query;
    const q = { universityCode: req.user.universityCode };
    if (year) q.year = Number(year);
    if (department) q.department = department;
    if (session) q.session = session;
    res.json(await Timetable.find(q));
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;