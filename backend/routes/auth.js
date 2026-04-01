const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const University = require('../models/University');
const { sendOTPEmail } = require('../utils/emailService');
const { generateOTP } = require('../utils/generateCode');
const { protect } = require('../middleware/auth');

// POST /api/auth/login — step 1
router.post('/login', async (req, res) => {
  try {
    const { email, password, universityCode, isSuperAdmin } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    let user;
    if (isSuperAdmin) {
      // Super admin doesn't need university code
      user = await User.findOne({ email: email.toLowerCase(), role: 'superadmin' });
      if (!user) return res.status(401).json({ message: 'Super admin not found' });
    } else {
      if (!universityCode) return res.status(400).json({ message: 'University code required' });
      const uni = await University.findOne({ code: universityCode.toUpperCase() });
      if (!uni) return res.status(400).json({ message: 'Invalid university code' });
      user = await User.findOne({ email: email.toLowerCase(), universityCode: universityCode.toUpperCase() });
      if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) return res.status(401).json({ message: 'Account deactivated. Contact admin.' });
    if (!user.isVerified) return res.status(401).json({ message: 'Email not verified.' });
    if (user.role === 'teacher' && user.isApproved === false) return res.status(401).json({ message: 'Account pending admin approval. Check your email.' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const otp = generateOTP();
    user.otpCode = otp;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    await sendOTPEmail(user.email, otp, user.name);
    res.json({ message: 'OTP sent to your email', email: user.email });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: error.message });
  }
});

// POST /api/auth/verify-login-otp — step 2
router.post('/verify-login-otp', async (req, res) => {
  try {
    const { email, universityCode, otp, isSuperAdmin } = req.body;
    let user;
    if (isSuperAdmin) {
      user = await User.findOne({ email: email.toLowerCase(), role: 'superadmin' });
    } else {
      user = await User.findOne({ email: email.toLowerCase(), universityCode: universityCode?.toUpperCase() });
    }
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!user.otpCode || user.otpCode !== otp) return res.status(400).json({ message: 'Invalid OTP' });
    if (new Date() > user.otpExpires) {
      user.otpCode = undefined; user.otpExpires = undefined;
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ message: 'OTP expired. Please login again.' });
    }
    user.otpCode = undefined; user.otpExpires = undefined;
    await user.save({ validateBeforeSave: false });

    const university = user.universityCode ? await University.findOne({ code: user.universityCode }) : null;
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
    res.json({
      token,
      user: {
        id: user._id, name: user.name, email: user.email,
        role: user.role, universityCode: user.universityCode,
        rollNumber: user.rollNumber, year: user.year,
        section: user.section, department: user.department,
        assignedYears: user.assignedYears, assignedSections: user.assignedSections,
        isVerified: user.isVerified, avatar: user.avatar, bio: user.bio,
      },
      university: university ? { name: university.name, code: university.code } : null,
    });
  } catch (error) { res.status(500).json({ message: error.message }); }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password -otpCode -otpExpires');
    const university = user.universityCode ? await University.findOne({ code: user.universityCode }) : null;
    res.json({ user, university });
  } catch (error) { res.status(500).json({ message: error.message }); }
});

module.exports = router;