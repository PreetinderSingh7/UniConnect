const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Attendance = require('../models/Attendance');
const Marks = require('../models/Marks');
const Assignment = require('../models/Assignment');
const Placement = require('../models/Placement');
const Notification = require('../models/Notification');
const Classroom = require('../models/Classroom');
const User = require('../models/User');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ── POST full AI analysis
router.post('/analyze', protect, async (req, res) => {
  try {
    const user = req.user;
    const code = user.universityCode;
    const { focus } = req.body; // optional: 'attendance', 'marks', 'overall'
    let contextData = {};
    let prompt = '';

    if (user.role === 'student') {
      const classrooms = await Classroom.find({ _id: { $in: user.enrolledClassrooms } })
        .populate('subject', 'name').populate('teacher', 'name');

      const attendanceRecords = await Attendance.find({ student: user._id, universityCode: code });
      const marksRecords = await Marks.find({ student: user._id, universityCode: code })
        .populate('classroom', 'name');
      const recentAssignments = await Assignment.find({ classroom: { $in: user.enrolledClassrooms } })
        .sort({ createdAt: -1 }).limit(10).populate('classroom', 'name');
      const notifications = await Notification.find({ universityCode: code, targetRole: { $in: ['all', 'student'] } })
        .sort({ createdAt: -1 }).limit(5);

      const attMap = {};
      for (const rec of attendanceRecords) {
        const key = String(rec.classroom);
        if (!attMap[key]) attMap[key] = { present: 0, total: 0 };
        attMap[key].total++;
        if (rec.status === 'present' || rec.status === 'late') attMap[key].present++;
      }

      const subjectStats = classrooms.map(c => {
        const att = attMap[String(c._id)];
        const pct = att && att.total > 0 ? Math.round((att.present / att.total) * 100) : null;
        return { subject: c.subject?.name, attendancePct: pct, totalClasses: att?.total || 0 };
      });

      const marksStats = marksRecords.map(m => ({
        subject: m.classroom?.name,
        st1: m.st1, st2: m.st2, st3: m.st3, endTerm: m.endTerm,
        avg: Math.round(((m.st1 || 0) + (m.st2 || 0) + (m.st3 || 0)) / 3),
      }));

      const overdueAssignments = recentAssignments.filter(a => a.dueDate && new Date(a.dueDate) < new Date());
      const upcomingAssignments = recentAssignments.filter(a => a.dueDate && new Date(a.dueDate) >= new Date());

      const placements = user.year >= 3
        ? await Placement.find({ universityCode: code, status: 'active', eligibleYears: user.year })
        : [];

      contextData = {
        studentName: user.name,
        year: user.year,
        section: user.section,
        totalSubjects: classrooms.length,
        subjectAttendance: subjectStats,
        marksData: marksStats,
        overdueAssignments: overdueAssignments.map(a => a.title),
        upcomingAssignments: upcomingAssignments.map(a => ({ title: a.title, due: a.dueDate })),
        recentNotifications: notifications.map(n => n.title),
        placements: placements.length,
      };

      prompt = `You are an intelligent academic advisor AI for UniConnect. 
Analyze this student's complete academic data and provide a comprehensive, personalized report.

Student Data:
${JSON.stringify(contextData, null, 2)}

${focus === 'attendance' ? 'Focus especially on attendance patterns and warnings.' : ''}
${focus === 'marks' ? 'Focus especially on marks performance and improvement suggestions.' : ''}

Provide a well-structured report with:
1. **Overall Academic Health** (2-3 sentences with emoji indicators ✅⚠️❌)
2. **Attendance Analysis** (specific subjects with % and warnings if below 75%)
3. **Marks Performance** (highlight weak subjects, celebrate strong ones)
4. **Assignments Status** (overdue warnings, upcoming deadlines)
5. **Recent Announcements** (summarize notifications if any)
6. **Placement Readiness** (if year 3/4)
7. **3 Specific Action Items** (numbered, concrete steps to improve)
8. **Motivational Close** (one encouraging sentence)

Use markdown formatting. Keep total under 400 words. Be specific with numbers.`;

    } else if (user.role === 'admin') {
      const [students, teachers, classrooms, pending, placements] = await Promise.all([
        User.countDocuments({ universityCode: code, role: 'student', isActive: true }),
        User.countDocuments({ universityCode: code, role: 'teacher', isActive: true }),
        Classroom.countDocuments({ universityCode: code, isActive: true }),
        User.countDocuments({ universityCode: code, role: 'teacher', isApproved: false }),
        Placement.countDocuments({ universityCode: code, status: 'active' }),
      ]);

      contextData = { students, teachers, classrooms, pendingTeachers: pending, activePlacements: placements };
      prompt = `You are an admin assistant AI for UniConnect university platform.
Analyze this university's current status and provide an executive summary.

Data: ${JSON.stringify(contextData, null, 2)}

Provide:
1. **University Status Overview** 
2. **Key Metrics Analysis**
3. **Action Items Required**
4. **Recommendations**

Keep it under 250 words, professional tone.`;

    } else if (user.role === 'teacher') {
      const classrooms = await Classroom.find({ _id: { $in: user.assignedClassrooms }, universityCode: code })
        .populate('subject', 'name').populate('students', '_id');
      const assignments = await Assignment.find({ teacher: user._id }).sort({ createdAt: -1 }).limit(5);

      contextData = {
        teacherName: user.name,
        totalClassrooms: classrooms.length,
        subjects: classrooms.map(c => ({ name: c.subject?.name, students: c.students?.length || 0 })),
        recentAssignments: assignments.length,
      };
      prompt = `You are a teaching assistant AI. Analyze this teacher's workload and provide advice.
Data: ${JSON.stringify(contextData, null, 2)}
Provide brief insights on workload, suggestions for student engagement, and teaching tips. Max 200 words.`;

    } else if (user.role === 'warden') {
      const warden = await User.findById(user._id).select('assignedHostel');
      if (warden?.assignedHostel) {
        const GatePass = require('../models/GatePass');
        const HostelApplication = require('../models/HostelApplication');
        const Payment = require('../models/Payment');
        const [residents, pendingApps, pendingPasses, pendingPayments] = await Promise.all([
          HostelApplication.countDocuments({ hostel: warden.assignedHostel, status: 'approved' }),
          HostelApplication.countDocuments({ hostel: warden.assignedHostel, status: 'pending' }),
          GatePass.countDocuments({ hostel: warden.assignedHostel, status: 'pending' }),
          Payment.countDocuments({ hostel: warden.assignedHostel, status: 'pending' }),
        ]);
        contextData = { residents, pendingApplications: pendingApps, pendingGatePasses: pendingPasses, pendingPayments };
      }
      prompt = `You are a hostel management AI assistant. Analyze this warden's current situation and provide management advice.
Data: ${JSON.stringify(contextData, null, 2)}
Give actionable management advice in under 200 words.`;
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    const summary = result.response.text();

    res.json({ summary, data: contextData, generatedAt: new Date() });
  } catch (e) {
    console.error('Summary AI error:', e);
    res.status(500).json({ message: 'AI analysis failed: ' + e.message });
  }
});

// ── GET login alerts (lightweight, no AI)
router.get('/login-brief', protect, async (req, res) => {
  try {
    const user = req.user;
    const code = user.universityCode;
    const alerts = [];

    if (user.role === 'student') {
      const attendanceRecords = await Attendance.find({ student: user._id, universityCode: code });
      const classrooms = await Classroom.find({ _id: { $in: user.enrolledClassrooms } }).populate('subject', 'name');

      const attMap = {};
      for (const rec of attendanceRecords) {
        const key = String(rec.classroom);
        if (!attMap[key]) attMap[key] = { present: 0, total: 0 };
        attMap[key].total++;
        if (rec.status === 'present' || rec.status === 'late') attMap[key].present++;
      }

      for (const c of classrooms) {
        const att = attMap[String(c._id)];
        if (att && att.total > 0) {
          const pct = Math.round((att.present / att.total) * 100);
          if (pct < 75) alerts.push({
            type: 'attendance', severity: pct < 60 ? 'high' : 'medium',
            message: `Low attendance in ${c.subject?.name || c.name}: ${pct}%`,
          });
        }
      }

      const upcoming = await Assignment.find({
        classroom: { $in: user.enrolledClassrooms },
        dueDate: { $gte: new Date(), $lte: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) },
      }).populate('classroom', 'name');
      for (const a of upcoming) {
        alerts.push({ type: 'assignment', severity: 'medium', message: `Due soon: "${a.title}"` });
      }

      if (user.year >= 3) {
        const count = await Placement.countDocuments({ universityCode: code, status: 'active', eligibleYears: user.year, deadline: { $gte: new Date() } });
        if (count > 0) alerts.push({ type: 'placement', severity: 'low', message: `${count} placement opportunity${count > 1 ? 'ies' : 'y'} available!` });
      }

      // Hostel alerts
      if (user.isHostelStudent) {
        const Payment = require('../models/Payment');
        const overdue = await Payment.countDocuments({ student: user._id, status: 'overdue' });
        if (overdue > 0) alerts.push({ type: 'payment', severity: 'high', message: `${overdue} hostel payment(s) overdue!` });

        const GatePass = require('../models/GatePass');
        const approved = await GatePass.findOne({ student: user._id, status: 'approved' });
        if (approved) alerts.push({ type: 'gatepass', severity: 'low', message: 'You have an approved gate pass' });
      }

    } else if (user.role === 'admin') {
      const pending = await User.countDocuments({ universityCode: code, role: 'teacher', isApproved: false });
      if (pending > 0) alerts.push({ type: 'approval', severity: 'medium', message: `${pending} teacher approval(s) pending` });

    } else if (user.role === 'warden') {
      const warden = await User.findById(user._id).select('assignedHostel');
      if (warden?.assignedHostel) {
        const GatePass = require('../models/GatePass');
        const HostelApplication = require('../models/HostelApplication');
        const HostelComplaint = require('../models/HostelComplaint');
        const [pendingPasses, pendingApps, openComplaints] = await Promise.all([
          GatePass.countDocuments({ hostel: warden.assignedHostel, status: 'pending' }),
          HostelApplication.countDocuments({ hostel: warden.assignedHostel, status: 'pending' }),
          HostelComplaint.countDocuments({ hostel: warden.assignedHostel, status: 'open' }),
        ]);
        if (pendingPasses > 0) alerts.push({ type: 'gatepass', severity: 'medium', message: `${pendingPasses} gate pass(es) pending approval` });
        if (pendingApps > 0) alerts.push({ type: 'application', severity: 'medium', message: `${pendingApps} hostel application(s) pending` });
        if (openComplaints > 0) alerts.push({ type: 'complaint', severity: 'medium', message: `${openComplaints} open complaint(s) need attention` });
      }
    }

    res.json({ alerts, role: user.role });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;