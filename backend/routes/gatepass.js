const express = require('express');
const router = express.Router();
const GatePass = require('../models/GatePass');
const HostelApplication = require('../models/HostelApplication');
const User = require('../models/User');
const crypto = require('crypto');
const { protect, wardenOnly, adminOrWarden } = require('../middleware/auth');
const nodemailer = require('nodemailer');

const makeTransporter = () => nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT),
  secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const sendEmail = async (to, subject, html) => {
  try {
    await makeTransporter().sendMail({
      from: `"UniConnect" <${process.env.EMAIL_USER}>`,
      to, subject, html,
    });
  } catch (e) { console.log('Email error:', e.message); }
};

// ── STUDENT: request gate pass (sends email to parent)
router.post('/', protect, async (req, res) => {
  try {
    const app = await HostelApplication.findOne({
      student: req.user._id,
      status: 'approved',
    });
    if (!app) return res.status(403).json({ message: 'Only approved hostel residents can request gate passes' });

    // Parent email is mandatory
    const parentEmail = req.body.parentEmail || app.parentEmail;
    if (!parentEmail) {
      return res.status(400).json({ message: 'Parent email is required for gate pass. Please update your hostel application.' });
    }

    // Generate a secure token for parent verification
    const token = crypto.randomBytes(32).toString('hex');

    const gatePass = await GatePass.create({
      universityCode: req.user.universityCode,
      student: req.user._id,
      hostel: app.hostel,
      reason: req.body.reason,
      destination: req.body.destination,
      outDate: req.body.outDate,
      outTime: req.body.outTime,
      returnDate: req.body.returnDate,
      returnTime: req.body.returnTime,
      type: req.body.type || 'day',
      contactDuringLeave: req.body.contactDuringLeave || '',
      parentConsent: false,
      parentEmail,
      parentName: req.body.parentName || app.parentName || '',
      parentVerificationToken: token,
      status: 'pending',
    });

    // Send parent verification email
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const approveUrl = `${baseUrl}/parent-verify?token=${token}&action=approve&passId=${gatePass._id}`;
    const rejectUrl = `${baseUrl}/parent-verify?token=${token}&action=reject&passId=${gatePass._id}`;

    await sendEmail(parentEmail, `🎓 Gate Pass Request from ${req.user.name} — UniConnect`,
      `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:32px;border-radius:16px;max-width:560px;margin:0 auto">
        <div style="text-align:center;margin-bottom:24px">
          <div style="font-size:48px">🎓</div>
          <h2 style="color:#3b82f6;margin:8px 0">Gate Pass Request</h2>
        </div>
        <div style="background:#0d1424;border:1px solid #1e3354;border-radius:12px;padding:20px;margin-bottom:20px">
          <p style="margin:0 0 8px;color:#94a3b8">Your child <strong style="color:#fff">${req.user.name}</strong> has requested a gate pass:</p>
          <table style="width:100%;border-collapse:collapse">
            <tr><td style="padding:6px 0;color:#64748b">Destination</td><td style="padding:6px 0;color:#fff">${req.body.destination}</td></tr>
            <tr><td style="padding:6px 0;color:#64748b">Reason</td><td style="padding:6px 0;color:#fff">${req.body.reason}</td></tr>
            <tr><td style="padding:6px 0;color:#64748b">Out Date</td><td style="padding:6px 0;color:#fff">${new Date(req.body.outDate).toLocaleDateString()} at ${req.body.outTime}</td></tr>
            <tr><td style="padding:6px 0;color:#64748b">Return</td><td style="padding:6px 0;color:#fff">${new Date(req.body.returnDate).toLocaleDateString()} at ${req.body.returnTime}</td></tr>
            <tr><td style="padding:6px 0;color:#64748b">Type</td><td style="padding:6px 0;color:#fff">${req.body.type || 'Day Pass'}</td></tr>
          </table>
        </div>
        <p style="color:#94a3b8;margin-bottom:20px">To verify your identity and approve/reject this request, please click one of the buttons below. <strong style="color:#fbbf24">You will need to take a quick selfie for identity verification.</strong></p>
        <div style="display:flex;gap:12px;margin-bottom:24px">
          <a href="${approveUrl}" style="flex:1;display:block;padding:14px;background:linear-gradient(135deg,#059669,#10b981);color:#fff;text-align:center;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px">✅ Approve Request</a>
          <a href="${rejectUrl}" style="flex:1;display:block;padding:14px;background:linear-gradient(135deg,#dc2626,#ef4444);color:#fff;text-align:center;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px">❌ Reject Request</a>
        </div>
        <p style="color:#475569;font-size:12px;text-align:center">This link expires in 48 hours. Pass #${gatePass.passNumber}</p>
      </div>`
    );

    // Update status to parent_notified
    gatePass.status = 'parent_notified';
    await gatePass.save();

    res.status(201).json({
      message: `Gate pass requested. Your parent at ${parentEmail} has been notified and must approve it.`,
      gatePass,
    });
  } catch (e) {
    console.error('Gate pass error:', e);
    res.status(500).json({ message: e.message });
  }
});

// ── PUBLIC: Parent verification page — GET pass info by token
router.get('/parent-verify/:token', async (req, res) => {
  try {
    const pass = await GatePass.findOne({ parentVerificationToken: req.params.token })
      .populate('student', 'name rollNumber year avatar')
      .populate('hostel', 'name');
    if (!pass) return res.status(404).json({ message: 'Invalid or expired verification link' });
    if (['approved', 'rejected', 'parent_rejected'].includes(pass.status)) {
      return res.json({ alreadyActioned: true, status: pass.status, pass });
    }
    // Return safe pass info for parent UI
    res.json({
      passId: pass._id,
      passNumber: pass.passNumber,
      studentName: pass.student?.name,
      studentRollNumber: pass.student?.rollNumber,
      destination: pass.destination,
      reason: pass.reason,
      outDate: pass.outDate,
      outTime: pass.outTime,
      returnDate: pass.returnDate,
      returnTime: pass.returnTime,
      type: pass.type,
      hostelName: pass.hostel?.name,
      status: pass.status,
    });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── PUBLIC: Parent submits selfie + approval/rejection
router.post('/parent-verify', async (req, res) => {
  try {
    const { token, action, selfieData, reason } = req.body;
    const pass = await GatePass.findOne({ parentVerificationToken: token });
    if (!pass) return res.status(404).json({ message: 'Invalid or expired token' });
    if (['approved', 'rejected', 'parent_rejected'].includes(pass.status)) {
      return res.status(400).json({ message: 'This gate pass has already been actioned' });
    }

    if (action === 'approve') {
      if (!selfieData) return res.status(400).json({ message: 'Selfie is required for verification' });
      pass.parentSelfie = selfieData;
      pass.parentApprovedAt = new Date();
      pass.parentConsent = true;
      pass.status = 'warden_review'; // Ready for warden to verify face
    } else if (action === 'reject') {
      pass.parentRejectedAt = new Date();
      pass.parentRejectionReason = reason || 'Parent did not approve';
      pass.status = 'parent_rejected';
    }

    await pass.save();

    // Notify warden if parent approved
    if (action === 'approve') {
      const hostel = await require('../models/Hostel').findById(pass.hostel).populate('warden', 'email name');
      if (hostel?.warden?.email) {
        await sendEmail(hostel.warden.email, `👤 Gate Pass Ready for Review — ${pass.passNumber}`,
          `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
            <h3 style="color:#3b82f6">Parent Approved — Face Verification Needed</h3>
            <p>Pass <strong>#${pass.passNumber}</strong> has been approved by the parent and is ready for your face verification.</p>
            <p>Please login to the warden panel to verify the parent's identity.</p>
          </div>`
        );
      }
    }

    // Notify student
    const student = await User.findById(pass.student).select('email name');
    if (student) {
      await sendEmail(student.email,
        action === 'approve' ? '✅ Parent Approved Your Gate Pass' : '❌ Parent Rejected Your Gate Pass',
        `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
          <h3 style="color:${action === 'approve' ? '#10b981' : '#ef4444'}">${action === 'approve' ? 'Parent Approved!' : 'Parent Rejected'}</h3>
          <p>Hello <strong>${student.name}</strong>, your gate pass request (${pass.passNumber}) has been ${action === 'approve' ? 'approved by your parent and sent to the warden for final verification' : `rejected by your parent. Reason: ${reason || 'Not provided'}`}.</p>
        </div>`
      );
    }

    res.json({ message: action === 'approve' ? 'Identity verified. Warden will review shortly.' : 'Gate pass rejected.' });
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

// ── WARDEN: approve (after face verification)
router.put('/:id/approve', protect, adminOrWarden, async (req, res) => {
  try {
    const { remarks, faceVerified, faceNote } = req.body;
    const pass = await GatePass.findById(req.params.id)
      .populate('student', 'name email')
      .populate('hostel', 'name');
    if (!pass) return res.status(404).json({ message: 'Not found' });

    pass.status = 'approved';
    pass.approvedBy = req.user._id;
    pass.approvedAt = new Date();
    pass.remarks = remarks || '';
    pass.wardenFaceVerified = faceVerified !== false;
    pass.wardenFaceNote = faceNote || '';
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
          ${remarks ? `<p><strong>Note:</strong> ${remarks}</p>` : ''}
        </div>
        <p style="color:#64748b;font-size:12px">Show this email at the gate.</p>
      </div>`
    );
    res.json({ message: 'Approved', pass });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── WARDEN: reject
router.put('/:id/reject', protect, adminOrWarden, async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    const pass = await GatePass.findById(req.params.id).populate('student', 'name email');
    if (!pass) return res.status(404).json({ message: 'Not found' });
    pass.status = 'rejected';
    pass.rejectionReason = rejectionReason || 'Not approved';
    pass.approvedBy = req.user._id;
    pass.approvedAt = new Date();
    await pass.save();
    await sendEmail(pass.student.email, `❌ Gate Pass Not Approved — UniConnect`,
      `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
        <h2 style="color:#ef4444">Gate Pass Rejected</h2>
        <p>Hello ${pass.student.name}, your request was not approved. Reason: ${rejectionReason}</p>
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