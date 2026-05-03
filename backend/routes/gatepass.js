const express = require('express');
const router = express.Router();
const GatePass = require('../models/GatePass');
const HostelApplication = require('../models/HostelApplication');
const User = require('../models/User');
const { protect, wardenOnly, adminOrWarden } = require('../middleware/auth');
const nodemailer = require('nodemailer');

const makeTransporter = () => nodemailer.createTransport({
  host: process.env.EMAIL_HOST, port: Number(process.env.EMAIL_PORT), secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const sendEmail = async (to, subject, html) => {
  try { await makeTransporter().sendMail({ from: `"UniConnect" <${process.env.EMAIL_USER}>`, to, subject, html }); }
  catch (e) { console.log('Email error:', e.message); }
};

// ── STUDENT: request gate pass
router.post('/', protect, async (req, res) => {
  try {
    const app = await HostelApplication.findOne({ student: req.user._id, status: 'approved' });
    if (!app) return res.status(403).json({ message: 'Only approved hostel students can request gate passes' });

    const gatePass = await GatePass.create({
      universityCode: req.user.universityCode,
      student: req.user._id,
      hostel: app.hostel,
      ...req.body,
    });
    res.status(201).json({ message: 'Gate pass requested', gatePass });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── STUDENT: get my gate passes
router.get('/my', protect, async (req, res) => {
  try {
    const passes = await GatePass.find({ student: req.user._id })
      .populate('hostel', 'name')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(passes);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── WARDEN: get all gate passes
router.get('/', protect, adminOrWarden, async (req, res) => {
  try {
    let hostelId = null;
    if (req.user.role === 'warden') {
      const warden = await User.findById(req.user._id).select('assignedHostel');
      hostelId = warden?.assignedHostel;
    }

    const query = { universityCode: req.user.universityCode };
    if (hostelId) query.hostel = hostelId;
    if (req.query.status) query.status = req.query.status;

    const passes = await GatePass.find(query)
      .populate('student', 'name email rollNumber year section phone avatar')
      .populate('hostel', 'name')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(passes);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── WARDEN: approve
router.put('/:id/approve', protect, adminOrWarden, async (req, res) => {
  try {
    const { remarks } = req.body;
    const pass = await GatePass.findById(req.params.id)
      .populate('student', 'name email')
      .populate('hostel', 'name');
    if (!pass) return res.status(404).json({ message: 'Not found' });

    pass.status = 'approved';
    pass.approvedBy = req.user._id;
    pass.approvedAt = new Date();
    pass.remarks = remarks || '';
    await pass.save();

    await sendEmail(pass.student.email, `✅ Gate Pass Approved #${pass.passNumber} — UniConnect`,
      `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px;max-width:500px">
        <h2 style="color:#10b981">Gate Pass Approved! 🎉</h2>
        <p>Hello <strong>${pass.student.name}</strong>,</p>
        <p>Your gate pass has been approved by the warden.</p>
        <div style="background:#0d1424;border:1px solid #1e3354;border-radius:12px;padding:16px;margin:16px 0">
          <p><strong>Pass No:</strong> ${pass.passNumber}</p>
          <p><strong>Destination:</strong> ${pass.destination}</p>
          <p><strong>Out:</strong> ${new Date(pass.outDate).toLocaleDateString()} at ${pass.outTime}</p>
          <p><strong>Return:</strong> ${new Date(pass.returnDate).toLocaleDateString()} at ${pass.returnTime}</p>
          ${remarks ? `<p><strong>Warden Note:</strong> ${remarks}</p>` : ''}
        </div>
        <p style="color:#64748b;font-size:12px">Show this email at the gate. Valid only for specified dates.</p>
      </div>`
    );
    res.json({ message: 'Approved', pass });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── WARDEN: reject
router.put('/:id/reject', protect, adminOrWarden, async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    const pass = await GatePass.findById(req.params.id)
      .populate('student', 'name email');
    if (!pass) return res.status(404).json({ message: 'Not found' });

    pass.status = 'rejected';
    pass.rejectionReason = rejectionReason || 'Not approved';
    pass.approvedBy = req.user._id;
    pass.approvedAt = new Date();
    await pass.save();

    await sendEmail(pass.student.email, `❌ Gate Pass Not Approved — UniConnect`,
      `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
        <h2 style="color:#ef4444">Gate Pass Not Approved</h2>
        <p>Hello <strong>${pass.student.name}</strong>,</p>
        <p>Your gate pass request was not approved.</p>
        <p><strong>Reason:</strong> ${rejectionReason || 'Contact the warden for details.'}</p>
      </div>`
    );
    res.json({ message: 'Rejected' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── WARDEN: mark used
router.put('/:id/mark-used', protect, adminOrWarden, async (req, res) => {
  try {
    const pass = await GatePass.findByIdAndUpdate(req.params.id, { status: 'used' }, { new: true });
    res.json({ message: 'Marked as used', pass });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;