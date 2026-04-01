const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

router.use(protect);

// GET own profile
router.get('/', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -otpCode -otpExpires');
    res.json(user);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// PUT update profile (name, phone, bio, avatar)
router.put('/', async (req, res) => {
  try {
    const { name, phone, bio, avatar, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (bio !== undefined) user.bio = bio;
    if (avatar) user.avatar = avatar; // base64

    if (newPassword) {
      if (!currentPassword) return res.status(400).json({ message: 'Current password required' });
      const match = await user.comparePassword(currentPassword);
      if (!match) return res.status(400).json({ message: 'Current password is incorrect' });
      user.password = newPassword;
    }

    await user.save();
    const updated = user.toObject();
    delete updated.password; delete updated.otpCode; delete updated.otpExpires;
    res.json(updated);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;