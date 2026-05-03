const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Classroom = require('../models/Classroom');
const Assignment = require('../models/Assignment');
const { protect } = require('../middleware/auth');

router.use(protect);

// GET messages — include imageData + imageType
router.get('/:classroomId/messages', async (req, res) => {
  try {
    const messages = await Message.find({ classroom: req.params.classroomId })
      .populate('sender', 'name role avatar')
      .sort('createdAt')
      .limit(100);
    // Ensure imageData is included in response
    const result = messages.map(m => ({
      _id: m._id,
      classroom: m.classroom,
      sender: m.sender,
      content: m.content,
      type: m.type,
      imageData: m.imageData || '',
      imageType: m.imageType || '',
      universityCode: m.universityCode,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    }));
    res.json(result);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// POST message
router.post('/:classroomId/messages', async (req, res) => {
  try {
    const { content, type, imageData, imageType } = req.body;
    const msgData = {
      classroom: req.params.classroomId,
      sender: req.user._id,
      content: content || '',
      type: type || 'text',
      universityCode: req.user.universityCode,
    };
    // Only add image fields if present
    if (imageData) { msgData.imageData = imageData; msgData.imageType = imageType || 'image/jpeg'; }

    const message = await Message.create(msgData);
    const populated = await Message.findById(message._id).populate('sender', 'name role avatar');

    res.status(201).json({
      _id: populated._id,
      classroom: populated.classroom,
      sender: populated.sender,
      content: populated.content,
      type: populated.type,
      imageData: populated.imageData || '',
      imageType: populated.imageType || '',
      universityCode: populated.universityCode,
      createdAt: populated.createdAt,
    });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET assignments
router.get('/:classroomId/assignments', async (req, res) => {
  try {
    const assignments = await Assignment.find({ classroom: req.params.classroomId })
      .populate('teacher', 'name')
      .sort('-createdAt');
    res.json(assignments);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET classroom details — with full student repair
router.get('/:classroomId/details', async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.classroomId)
      .populate('subject', 'name code credits')
      .populate('teacher', 'name email avatar')
      .populate('students', 'name rollNumber email year section avatar department');

    if (!classroom) return res.status(404).json({ message: 'Classroom not found' });

    if (!classroom.students || classroom.students.length === 0) {
      const User = require('../models/User');
      let found = await User.find({
        enrolledClassrooms: classroom._id,
        role: 'student', isActive: true,
      }).select('name rollNumber email year section avatar department');

      if (!found.length) {
        const q = { universityCode: classroom.universityCode, role: 'student', year: classroom.year, isActive: true };
        if (classroom.section && classroom.section !== 'General') q.section = classroom.section;
        found = await User.find(q).select('name rollNumber email year section avatar department');
      }

      if (found.length > 0) {
        await Classroom.findByIdAndUpdate(classroom._id, { $set: { students: found.map(s => s._id) } });
        const updated = await Classroom.findById(classroom._id)
          .populate('subject', 'name code credits')
          .populate('teacher', 'name email avatar')
          .populate('students', 'name rollNumber email year section avatar department');
        return res.json(updated);
      }
    }
    res.json(classroom);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;