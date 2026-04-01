const express = require('express');
const router = express.Router();
const User = require('../models/User');
const University = require('../models/University');
const Classroom = require('../models/Classroom');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');
// const University = require('../models/University');
// Super admin middleware - only superadmin role
const superAdminOnly = (req, res, next) => {
  if (req.user.role !== 'superadmin' && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Super admin access required' });
  }
  next();
};

router.use(protect, superAdminOnly);

// Platform-wide stats
router.get('/stats', async (req, res) => {
  try {
    const [totalUniversities, totalStudents, totalTeachers, totalClassrooms, totalMessages] = await Promise.all([
      University.countDocuments(),
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'teacher', isActive: true }),
      Classroom.countDocuments({ isActive: true }),
      Message.countDocuments(),
    ]);
    const pendingTeachers = await User.countDocuments({ role: 'teacher', isApproved: false });
    res.json({ totalUniversities, totalStudents, totalTeachers, totalClassrooms, totalMessages, pendingTeachers });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// All universities with their stats
router.get('/universities', async (req, res) => {
  try {
    const unis = await University.find().sort('-createdAt');
    const result = await Promise.all(unis.map(async u => {
      const [students, teachers, classrooms] = await Promise.all([
        User.countDocuments({ universityCode: u.code, role: 'student', isActive: true }),
        User.countDocuments({ universityCode: u.code, role: 'teacher', isActive: true }),
        Classroom.countDocuments({ universityCode: u.code, isActive: true }),
      ]);
      const admin = await User.findOne({ universityCode: u.code, role: 'admin' }).select('name email');
      return { ...u.toObject(), stats: { students, teachers, classrooms }, admin };
    }));
    res.json(result);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Get any university's data
router.get('/universities/:code', async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const uni = await University.findOne({ code });
    if (!uni) return res.status(404).json({ message: 'University not found' });

    const [students, teachers, classrooms, subjects] = await Promise.all([
      User.find({ universityCode: code, role: 'student', isActive: true }).select('name email year section department rollNumber').sort({ year: 1 }),
      User.find({ universityCode: code, role: 'teacher', isActive: true }).select('name email department isApproved').sort({ name: 1 }),
      Classroom.find({ universityCode: code, isActive: true }).populate('subject', 'name').populate('teacher', 'name').sort({ year: 1 }),
      Subject.find({ universityCode: code }).sort({ year: 1, name: 1 }),
    ]);

    res.json({ university: uni, students, teachers, classrooms, subjects });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Update university
router.put('/universities/:code', async (req, res) => {
  try {
    const uni = await University.findOneAndUpdate({ code: req.params.code.toUpperCase() }, req.body, { new: true });
    res.json(uni);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Deactivate university (soft delete)
router.delete('/universities/:code', async (req, res) => {
  try {
    await University.findOneAndUpdate({ code: req.params.code.toUpperCase() }, { isActive: false });
    res.json({ message: 'University deactivated' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Platform activity log (recent messages, registrations)
router.get('/activity', async (req, res) => {
  try {
    const recentUsers = await User.find({ role: { $in: ['student', 'teacher'] } })
      .select('name role universityCode createdAt isApproved')
      .sort('-createdAt').limit(20);
    const recentMessages = await Message.find()
      .populate('sender', 'name role universityCode')
      .sort('-createdAt').limit(20);
    res.json({ recentUsers, recentMessages });
  } catch (e) { res.status(500).json({ message: e.message }); }
});
// Create new university (super admin power)
router.post('/universities', async (req, res) => {
  try {
    const { name, address, email, phone, adminName, adminEmail, adminPassword, customCode } = req.body;
    if (!customCode || customCode.trim().length < 4)
      return res.status(400).json({ message: 'University code must be at least 4 characters' });
    const code = customCode.toUpperCase().replace(/\s+/g, '-');
    if (await University.findOne({ code }))
      return res.status(400).json({ message: `Code "${code}" already taken` });
    if (await User.findOne({ email: adminEmail?.toLowerCase() }))
      return res.status(400).json({ message: 'Admin email already in use' });

    await University.create({ name, code, address, email, phone, activeSession: '2024-2025' });
    await User.create({
      name: adminName, email: adminEmail, password: adminPassword,
      role: 'admin', universityCode: code,
      isVerified: true, isApproved: true, isActive: true,
    });
    res.status(201).json({ message: 'University created!', universityCode: code, adminEmail, universityName: name });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;