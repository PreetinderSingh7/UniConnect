const express = require('express');
const router = express.Router();
const Hostel = require('../models/Hostel');
const HostelApplication = require('../models/HostelApplication');
const HostelComplaint = require('../models/HostelComplaint');
const HostelDocument = require('../models/HostelDocument');
const Payment = require('../models/Payment');
const User = require('../models/User');
const University = require('../models/University');
const { protect, adminOnly, wardenOnly, adminOrWarden } = require('../middleware/auth');
const nodemailer = require('nodemailer');

const makeTransporter = () => nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: Number(process.env.EMAIL_PORT),
  secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const sendHostelEmail = async (to, subject, html) => {
  try {
    await makeTransporter().sendMail({
      from: `"UniConnect Hostel" <${process.env.EMAIL_USER}>`,
      to, subject, html,
    });
  } catch (e) { console.log('Hostel email error:', e.message); }
};

// ════════════════════════════════════════════════════════════
// ADMIN ROUTES
// ════════════════════════════════════════════════════════════

router.get('/admin/hostels', protect, adminOnly, async (req, res) => {
  try {
    const hostels = await Hostel.find({ universityCode: req.user.universityCode })
      .populate('warden', 'name email phone avatar');
    res.json(hostels);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/admin/hostels', protect, adminOnly, async (req, res) => {
  try {
    const hostel = await Hostel.create({ ...req.body, universityCode: req.user.universityCode });
    res.status(201).json(hostel);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/admin/hostels/:id', protect, adminOnly, async (req, res) => {
  try {
    const hostel = await Hostel.findOneAndUpdate(
      { _id: req.params.id, universityCode: req.user.universityCode },
      req.body, { new: true }
    ).populate('warden', 'name email phone');
    res.json(hostel);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.delete('/admin/hostels/:id', protect, adminOnly, async (req, res) => {
  try {
    await Hostel.findOneAndDelete({ _id: req.params.id, universityCode: req.user.universityCode });
    res.json({ message: 'Hostel deleted' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/admin/hostels/:id/assign-warden', protect, adminOnly, async (req, res) => {
  try {
    const { wardenId } = req.body;
    const hostel = await Hostel.findById(req.params.id);
    if (!hostel) return res.status(404).json({ message: 'Hostel not found' });
    if (hostel.warden) await User.findByIdAndUpdate(hostel.warden, { assignedHostel: null });
    hostel.warden = wardenId || null;
    await hostel.save();
    if (wardenId) {
      await User.findByIdAndUpdate(wardenId, {
        assignedHostel: hostel._id,
        universityCode: req.user.universityCode,
      });
    }
    const populated = await Hostel.findById(hostel._id).populate('warden', 'name email phone');
    res.json(populated);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/admin/wardens', protect, adminOnly, async (req, res) => {
  try {
    const wardens = await User.find({
      universityCode: req.user.universityCode,
      role: 'warden', isActive: true,
    }).select('-password').populate('assignedHostel', 'name type');
    res.json(wardens);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/admin/wardens', protect, adminOnly, async (req, res) => {
  try {
    const { name, email, password, phone, department } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: 'Email already registered' });
    const warden = await User.create({
      name, email, password, phone, department,
      role: 'warden', universityCode: req.user.universityCode,
      isVerified: true, isApproved: true, isActive: true,
    });
    await sendHostelEmail(email, '🏠 Warden Account Created — UniConnect',
      `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:32px;border-radius:16px;max-width:520px">
        <div style="text-align:center;margin-bottom:24px"><div style="font-size:48px">🏠</div><h2 style="color:#3b82f6">Welcome, ${name}!</h2></div>
        <div style="background:#0d1424;border:1px solid #1e3354;border-radius:12px;padding:20px;margin-bottom:20px">
          <p><strong>Email:</strong> ${email}</p><p><strong>Password:</strong> ${password}</p>
          <p><strong>University Code:</strong> ${req.user.universityCode}</p>
        </div>
        <p>You are now a <strong style="color:#3b82f6">Hostel Warden</strong> at UniConnect.</p>
        <p style="color:#ef4444;font-size:12px">⚠️ Change your password after first login.</p>
      </div>`
    );
    res.status(201).json({ message: 'Warden created', warden: { ...warden.toObject(), password: undefined } });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.delete('/admin/wardens/:id', protect, adminOnly, async (req, res) => {
  try {
    await Hostel.updateMany({ warden: req.params.id }, { warden: null });
    await User.findByIdAndUpdate(req.params.id, { isActive: false, assignedHostel: null });
    res.json({ message: 'Warden removed' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/admin/stats', protect, adminOnly, async (req, res) => {
  try {
    const code = req.user.universityCode;
    const [totalHostels, totalWardens, totalResidents, pendingApps, pendingPayments] = await Promise.all([
      Hostel.countDocuments({ universityCode: code }),
      User.countDocuments({ universityCode: code, role: 'warden', isActive: true }),
      HostelApplication.countDocuments({ universityCode: code, status: 'approved' }),
      HostelApplication.countDocuments({ universityCode: code, status: 'pending' }),
      Payment.countDocuments({ universityCode: code, status: 'pending' }),
    ]);
    res.json({ totalHostels, totalWardens, totalResidents, pendingApps, pendingPayments });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/admin/applications', protect, adminOnly, async (req, res) => {
  try {
    const query = { universityCode: req.user.universityCode };
    if (req.query.status) query.status = req.query.status;
    const apps = await HostelApplication.find(query)
      .populate('student', 'name email rollNumber year section phone avatar')
      .populate('hostel', 'name type')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(apps);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/admin/payments', protect, adminOnly, async (req, res) => {
  try {
    const payments = await Payment.find({ universityCode: req.user.universityCode })
      .populate('student', 'name rollNumber email')
      .populate('hostel', 'name')
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ════════════════════════════════════════════════════════════
// WARDEN ROUTES
// ════════════════════════════════════════════════════════════

// Helper: always re-fetch warden's hostelId from DB
const getWardenHostelId = async (userId) => {
  const w = await User.findById(userId).select('assignedHostel universityCode');
  return { hostelId: w?.assignedHostel || null, universityCode: w?.universityCode || '' };
};

router.get('/warden/stats', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId } = await getWardenHostelId(req.user._id);
    if (!hostelId) return res.json({ hostel: null, totalStudents: 0, pendingApplications: 0, pendingGatePasses: 0, pendingPayments: 0, openComplaints: 0, pendingDocuments: 0 });
    const GatePass = require('../models/GatePass');
    const [hostel, totalStudents, pendingApps, pendingGPs, pendingPays, openComplaints, pendingDocs] = await Promise.all([
      Hostel.findById(hostelId),
      HostelApplication.countDocuments({ hostel: hostelId, status: 'approved' }),
      HostelApplication.countDocuments({ hostel: hostelId, status: { $in: ['pending', 'checkout_requested'] } }),
      GatePass.countDocuments({ hostel: hostelId, status: 'pending' }),
      Payment.countDocuments({ hostel: hostelId, status: 'pending' }),
      HostelComplaint.countDocuments({ hostel: hostelId, status: { $in: ['open', 'in_progress'] } }),
      HostelDocument.countDocuments({ hostel: hostelId, status: 'pending' }),
    ]);
    res.json({ hostel, totalStudents, pendingApplications: pendingApps, pendingGatePasses: pendingGPs, pendingPayments: pendingPays, openComplaints, pendingDocuments: pendingDocs });
  } catch (e) { console.error('Warden stats error:', e); res.status(500).json({ message: e.message }); }
});

router.get('/warden/hostel', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId } = await getWardenHostelId(req.user._id);
    if (!hostelId) return res.json(null);
    const hostel = await Hostel.findById(hostelId).populate('warden', 'name email phone');
    res.json(hostel);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/warden/hostel', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId } = await getWardenHostelId(req.user._id);
    if (!hostelId) return res.status(400).json({ message: 'No hostel assigned' });
    const allowed = ['description', 'contactPhone', 'rules', 'facilities', 'totalRooms', 'totalCapacity'];
    const update = {};
    for (const key of allowed) { if (req.body[key] !== undefined) update[key] = req.body[key]; }
    const hostel = await Hostel.findByIdAndUpdate(hostelId, update, { new: true });
    res.json(hostel);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/warden/students', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId } = await getWardenHostelId(req.user._id);
    if (!hostelId) return res.json([]);
    const apps = await HostelApplication.find({ hostel: hostelId, status: 'approved' })
      .populate('student', 'name email rollNumber year section phone avatar department')
      .sort({ roomNumber: 1, createdAt: -1 });
    res.json(apps);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// GET room overview with full member details
router.get('/warden/rooms', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId } = await getWardenHostelId(req.user._id);
    if (!hostelId) return res.json({ rooms: [], occupied: {}, totalRooms: 0 });
    const hostel = await Hostel.findById(hostelId);
    const occupiedApps = await HostelApplication.find({
      hostel: hostelId,
      status: 'approved',
      roomNumber: { $ne: '' },
    }).populate('student', 'name rollNumber avatar year section phone email department');

    const occupiedMap = {};
    for (const app of occupiedApps) {
      if (!app.roomNumber) continue;
      if (!occupiedMap[app.roomNumber]) occupiedMap[app.roomNumber] = [];
      occupiedMap[app.roomNumber].push({
        student: app.student,
        appId: String(app._id),
        roomPreference: app.roomPreference,
        approvedDate: app.approvedDate,
      });
    }
    res.json({ rooms: hostel?.rooms || [], occupied: occupiedMap, totalRooms: hostel?.totalRooms || 0, totalCapacity: hostel?.totalCapacity || 0, hostelName: hostel?.name });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/warden/assign-room', protect, wardenOnly, async (req, res) => {
  try {
    const { applicationId, roomNumber } = req.body;
    const app = await HostelApplication.findById(applicationId).populate('student', 'name email');
    if (!app) return res.status(404).json({ message: 'Application not found' });
    app.roomNumber = roomNumber;
    await app.save();
    await sendHostelEmail(app.student.email, '🏠 Room Assigned — UniConnect',
      `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
        <h2 style="color:#10b981">Room Assigned!</h2>
        <p>Hello <strong>${app.student.name}</strong>,</p>
        <p>Your room: <strong style="color:#3b82f6;font-size:22px">${roomNumber}</strong></p>
      </div>`
    );
    res.json({ message: 'Room assigned', application: app });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/warden/applications', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId } = await getWardenHostelId(req.user._id);
    if (!hostelId) return res.json([]);
    const query = { hostel: hostelId };
    if (req.query.status) query.status = req.query.status;
    const apps = await HostelApplication.find(query)
      .populate('student', 'name email rollNumber year section phone avatar')
      .populate('approvedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(apps);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── APPROVE (fixed: properly sets isHostelStudent + hostelApplication)
router.put('/warden/applications/:id/approve', protect, wardenOnly, async (req, res) => {
  try {
    const { roomNumber, remarks } = req.body;
    const { universityCode } = await getWardenHostelId(req.user._id);
    const app = await HostelApplication.findById(req.params.id)
      .populate('student', 'name email _id')
      .populate('hostel', 'name monthlyFee _id');
    if (!app) return res.status(404).json({ message: 'Application not found' });

    app.status = 'approved';
    app.approvedBy = req.user._id;
    app.approvedDate = new Date();
    app.roomNumber = roomNumber || app.roomNumber || '';
    app.remarks = remarks || '';
    await app.save();

    // ── FIXED: always update student hostel status on approval
    await User.findByIdAndUpdate(app.student._id, {
      isHostelStudent: true,
      hostelApplication: app._id,
    });

    // Create fee record if none pending
    const existing = await Payment.findOne({
      student: app.student._id,
      hostel: app.hostel._id,
      type: 'monthly',
      status: 'pending',
    });
    if (!existing) {
      await Payment.create({
        universityCode: universityCode || req.user.universityCode,
        student: app.student._id,
        hostel: app.hostel._id,
        hostelApplication: app._id,
        type: 'monthly',
        amount: app.hostel.monthlyFee || 0,
        month: new Date().toLocaleString('default', { month: 'long' }),
        year: new Date().getFullYear(),
        status: 'pending',
        dueDate: new Date(new Date().setDate(10)),
      });
    }

    await sendHostelEmail(app.student.email, '✅ Hostel Application Approved!',
      `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
        <h2 style="color:#10b981">Approved! 🎉</h2>
        <p>Hello <strong>${app.student.name}</strong>, your application for <strong>${app.hostel.name}</strong> is approved!</p>
        ${roomNumber ? `<p>Room: <strong style="color:#3b82f6">${roomNumber}</strong></p>` : ''}
      </div>`
    );
    res.json({ message: 'Approved', application: app });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/warden/applications/:id/reject', protect, wardenOnly, async (req, res) => {
  try {
    const { rejectionReason } = req.body;
    const app = await HostelApplication.findById(req.params.id)
      .populate('student', 'name email').populate('hostel', 'name');
    if (!app) return res.status(404).json({ message: 'Not found' });
    app.status = 'rejected';
    app.rejectionReason = rejectionReason || 'No reason provided';
    app.approvedBy = req.user._id;
    await app.save();
    await sendHostelEmail(app.student.email, '❌ Hostel Application Update',
      `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
        <h2 style="color:#ef4444">Not Approved</h2>
        <p>Hello ${app.student.name}, your application was not approved.</p>
        <p><strong>Reason:</strong> ${rejectionReason || 'Contact hostel office.'}</p>
      </div>`
    );
    res.json({ message: 'Rejected' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── CHECKOUT (fixed: clears student hostel flags)
router.put('/warden/applications/:id/checkout', protect, wardenOnly, async (req, res) => {
  try {
    const { checkoutReason } = req.body;
    const app = await HostelApplication.findById(req.params.id)
      .populate('student', 'name email _id');
    if (!app) return res.status(404).json({ message: 'Not found' });
    app.status = 'checkedout';
    app.checkoutDate = new Date();
    app.checkoutReason = checkoutReason || '';
    await app.save();
    // ── FIXED: clear student hostel flags so they can re-apply
    await User.findByIdAndUpdate(app.student._id, {
      isHostelStudent: false,
      hostelApplication: null,
    });
    await sendHostelEmail(app.student.email, '🚪 Hostel Checkout Confirmed',
      `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
        <h2 style="color:#f59e0b">Checkout Confirmed</h2>
        <p>Hello ${app.student.name}, your checkout has been processed. You can re-apply for hostel accommodation anytime.</p>
      </div>`
    );
    res.json({ message: 'Checked out. Student can now re-apply.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/warden/complaints', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId } = await getWardenHostelId(req.user._id);
    if (!hostelId) return res.json([]);
    const query = { hostel: hostelId };
    if (req.query.status) query.status = req.query.status;
    const complaints = await HostelComplaint.find(query)
      .populate('student', 'name rollNumber avatar year section')
      .populate('resolvedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/warden/complaints/:id', protect, wardenOnly, async (req, res) => {
  try {
    const { status, wardenNote } = req.body;
    const update = { status, wardenNote };
    if (status === 'resolved') { update.resolvedAt = new Date(); update.resolvedBy = req.user._id; }
    const complaint = await HostelComplaint.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('student', 'name email');
    if (complaint?.student?.email) {
      await sendHostelEmail(complaint.student.email, '🔧 Complaint Update — UniConnect',
        `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
          <h3 style="color:#3b82f6">Complaint Status: ${status}</h3>
          <p>Your complaint "<strong>${complaint.title}</strong>" has been updated.</p>
          ${wardenNote ? `<p><strong>Warden Note:</strong> ${wardenNote}</p>` : ''}
        </div>`
      );
    }
    res.json(complaint);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── DOCUMENTS: warden sees all docs for their hostel students
router.get('/warden/documents', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId } = await getWardenHostelId(req.user._id);
    if (!hostelId) return res.json([]);
    // Get all approved students in this hostel
    const apps = await HostelApplication.find({
      hostel: hostelId,
      status: { $in: ['pending', 'approved'] },
    }).select('student');
    const studentIds = apps.map(a => String(a.student));
    const docs = await HostelDocument.find({ student: { $in: studentIds } })
      .populate('student', 'name rollNumber avatar year section')
      .populate('verifiedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(docs);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/warden/documents/:id', protect, wardenOnly, async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;
    const doc = await HostelDocument.findByIdAndUpdate(req.params.id, {
      status,
      rejectionReason: rejectionReason || '',
      verifiedBy: req.user._id,
      verifiedAt: new Date(),
    }, { new: true }).populate('student', 'name email');
    if (doc?.student?.email) {
      await sendHostelEmail(doc.student.email, `📄 Document ${status === 'verified' ? 'Verified ✅' : 'Rejected ❌'} — UniConnect`,
        `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
          <h3 style="color:${status === 'verified' ? '#10b981' : '#ef4444'}">Document ${status}</h3>
          <p>Your document "<strong>${doc.name}</strong>" has been ${status}.</p>
          ${rejectionReason ? `<p><strong>Reason:</strong> ${rejectionReason}</p>` : ''}
        </div>`
      );
    }
    res.json(doc);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/warden/payments', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId } = await getWardenHostelId(req.user._id);
    if (!hostelId) return res.json([]);
    const payments = await Payment.find({ hostel: hostelId })
      .populate('student', 'name rollNumber email avatar')
      .populate('recordedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/warden/payments', protect, wardenOnly, async (req, res) => {
  try {
    const { hostelId, universityCode } = await getWardenHostelId(req.user._id);
    const { studentId, hostelApplicationId, type, amount, month, year, paymentMethod, transactionId, notes } = req.body;
    const payment = await Payment.create({
      universityCode: universityCode || req.user.universityCode,
      student: studentId,
      hostel: hostelId,
      hostelApplication: hostelApplicationId,
      type, amount, month, year,
      status: 'paid',
      paidAt: new Date(),
      paymentMethod: paymentMethod || 'cash',
      transactionId: transactionId || '',
      notes: notes || '',
      recordedBy: req.user._id,
      dueDate: new Date(),
    });
    const populated = await Payment.findById(payment._id)
      .populate('student', 'name rollNumber email')
      .populate('hostel', 'name');
    const student = await User.findById(studentId);
    if (student) {
      await sendHostelEmail(student.email, `🧾 Receipt #${payment.receiptNumber} — UniConnect`,
        `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px;max-width:500px">
          <h2 style="color:#3b82f6">Payment Receipt 🧾</h2>
          <p>Hello <strong>${student.name}</strong>,</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0">
            <tr><td style="padding:8px;color:#64748b">Receipt No</td><td style="padding:8px;font-weight:bold">${payment.receiptNumber}</td></tr>
            <tr style="background:#0d1424"><td style="padding:8px;color:#64748b">Amount</td><td style="padding:8px;color:#10b981;font-weight:bold;font-size:18px">₹${amount}</td></tr>
            <tr><td style="padding:8px;color:#64748b">Period</td><td style="padding:8px">${month} ${year}</td></tr>
            <tr style="background:#0d1424"><td style="padding:8px;color:#64748b">Method</td><td style="padding:8px">${paymentMethod}</td></tr>
          </table>
        </div>`
      );
    }
    res.status(201).json(populated);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ════════════════════════════════════════════════════════════
// STUDENT ROUTES
// ════════════════════════════════════════════════════════════

router.get('/available', protect, async (req, res) => {
  try {
    const hostels = await Hostel.find({ universityCode: req.user.universityCode, isActive: true })
      .populate('warden', 'name email phone');
    res.json(hostels);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── APPLY (fixed: allow re-apply after checkout)
router.post('/apply', protect, async (req, res) => {
  try {
    // Only block if pending or approved (not checkedout or rejected)
    const existing = await HostelApplication.findOne({
      student: req.user._id,
      status: { $in: ['pending', 'approved', 'checkout_requested'] },
    });
    if (existing) return res.status(400).json({ message: 'You already have an active application' });

    const hostel = await Hostel.findById(req.body.hostelId);
    if (!hostel) return res.status(404).json({ message: 'Hostel not found' });
    const uni = await University.findOne({ code: req.user.universityCode });

    const app = await HostelApplication.create({
      universityCode: req.user.universityCode,
      student: req.user._id,
      hostel: req.body.hostelId,
      roomPreference: req.body.roomPreference || 'quad',
      emergencyContact: req.body.emergencyContact,
      emergencyPhone: req.body.emergencyPhone,
      medicalInfo: req.body.medicalInfo || '',
      session: uni?.activeSession || '',
    });
    res.status(201).json({ message: 'Application submitted!', application: app });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── GET my application (show most recent active/pending/checkedout)
router.get('/my-application', protect, async (req, res) => {
  try {
    // Get most recent application of any active status
    const app = await HostelApplication.findOne({
      student: req.user._id,
      status: { $in: ['pending', 'approved', 'checkout_requested'] },
    }).populate('hostel').populate('approvedBy', 'name').sort({ createdAt: -1 });
    res.json(app || null);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/request-checkout', protect, async (req, res) => {
  try {
    const app = await HostelApplication.findOne({
      student: req.user._id,
      status: 'approved',
    });
    if (!app) return res.status(404).json({ message: 'No active hostel booking found' });
    app.checkoutReason = req.body.reason || 'Student requested checkout';
    app.status = 'checkout_requested';
    await app.save();
    const hostel = await Hostel.findById(app.hostel).populate('warden', 'email name');
    if (hostel?.warden?.email) {
      await sendHostelEmail(hostel.warden.email, '🚪 Checkout Request',
        `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
          <h3 style="color:#f59e0b">Checkout Request</h3>
          <p><strong>${req.user.name}</strong> wants to checkout from ${hostel.name}.</p>
          <p><strong>Reason:</strong> ${req.body.reason || 'Not provided'}</p>
        </div>`
      );
    }
    res.json({ message: 'Checkout request submitted' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/my-payments', protect, async (req, res) => {
  try {
    const payments = await Payment.find({ student: req.user._id })
      .populate('hostel', 'name').populate('recordedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/my-payments', protect, async (req, res) => {
  try {
    const app = await HostelApplication.findOne({ student: req.user._id, status: 'approved' })
      .populate('hostel', 'name monthlyFee _id');
    if (!app) return res.status(400).json({ message: 'No active hostel booking' });
    const { type, amount, month, year, paymentMethod, transactionId, notes } = req.body;
    const payment = await Payment.create({
      universityCode: req.user.universityCode,
      student: req.user._id,
      hostel: app.hostel._id,
      hostelApplication: app._id,
      type: type || 'monthly',
      amount, month, year,
      status: 'pending',
      paymentMethod,
      transactionId: transactionId || '',
      notes: notes || '',
      dueDate: new Date(),
    });
    res.status(201).json({ message: 'Payment submitted for verification', payment });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// ── GET my documents (includes all statuses)
router.get('/my-documents', protect, async (req, res) => {
  try {
    const docs = await HostelDocument.find({ student: req.user._id })
      .populate('verifiedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(docs);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/my-documents', protect, async (req, res) => {
  try {
    const app = await HostelApplication.findOne({
      student: req.user._id,
      status: { $in: ['pending', 'approved'] },
    });
    const doc = await HostelDocument.create({
      universityCode: req.user.universityCode,
      student: req.user._id,
      hostelApplication: app?._id,
      hostel: app?.hostel,
      type: req.body.type,
      name: req.body.name,
      fileData: req.body.fileData,
      fileType: req.body.fileType || 'image/jpeg',
      fileSize: req.body.fileSize || 0,
    });
    res.status(201).json({ message: 'Document uploaded', document: doc });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/my-complaints', protect, async (req, res) => {
  try {
    const complaints = await HostelComplaint.find({ student: req.user._id })
      .populate('hostel', 'name').sort({ createdAt: -1 });
    res.json(complaints);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/my-complaints', protect, async (req, res) => {
  try {
    const app = await HostelApplication.findOne({ student: req.user._id, status: 'approved' });
    if (!app) return res.status(403).json({ message: 'Only approved residents can submit complaints' });
    const complaint = await HostelComplaint.create({
      universityCode: req.user.universityCode,
      student: req.user._id,
      hostel: app.hostel,
      hostelApplication: app._id,
      roomNumber: app.roomNumber || '',
      category: req.body.category,
      title: req.body.title,
      description: req.body.description,
      priority: req.body.priority || 'medium',
      images: req.body.images || [],
    });
    const hostel = await Hostel.findById(app.hostel).populate('warden', 'email');
    if (hostel?.warden?.email) {
      await sendHostelEmail(hostel.warden.email, `🔧 New Complaint: ${req.body.title}`,
        `<div style="font-family:Arial,sans-serif;background:#070c18;color:#fff;padding:30px;border-radius:12px">
          <h3 style="color:#f59e0b">New Complaint</h3>
          <p><strong>${req.user.name}</strong> (Room ${app.roomNumber || 'TBD'}): ${req.body.description}</p>
        </div>`
      );
    }
    res.status(201).json({ message: 'Complaint submitted', complaint });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/academic-fees', protect, async (req, res) => {
  try {
    const payments = await Payment.find({ student: req.user._id })
      .populate('hostel', 'name').sort({ createdAt: -1 });
    const summary = {
      totalPaid: payments.filter(p => p.status === 'paid').reduce((a, p) => a + p.amount, 0),
      totalPending: payments.filter(p => p.status === 'pending').reduce((a, p) => a + p.amount, 0),
      totalOverdue: payments.filter(p => p.status === 'overdue').reduce((a, p) => a + p.amount, 0),
      payments,
    };
    res.json(summary);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;