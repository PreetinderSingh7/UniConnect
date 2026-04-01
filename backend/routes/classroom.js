const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Classroom = require('../models/Classroom');
const Assignment = require('../models/Assignment');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/:classroomId/messages', async (req, res) => {
  try {
    const messages = await Message.find({ classroom: req.params.classroomId })
      .populate('sender', 'name role')
      .sort('createdAt')
      .limit(100);
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/:classroomId/messages', async (req, res) => {
  try {
    const message = await Message.create({
      classroom: req.params.classroomId,
      sender: req.user._id,
      content: req.body.content,
      type: req.body.type || 'text',
      universityCode: req.user.universityCode,
    });
    const populated = await message.populate('sender', 'name role');
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:classroomId/assignments', async (req, res) => {
  try {
    const assignments = await Assignment.find({ classroom: req.params.classroomId })
      .populate('teacher', 'name')
      .sort('-createdAt');
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:classroomId/details', async (req, res) => {
  try {
    const classroom = await Classroom.findById(req.params.classroomId)
      .populate('subject', 'name code credits')
      .populate('teacher', 'name email')
      .populate('students', 'name rollNumber');
    res.json(classroom);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;