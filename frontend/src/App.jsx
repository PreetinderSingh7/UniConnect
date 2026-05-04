import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageStudents from './pages/admin/ManageStudents';
import ManageTeachers from './pages/admin/ManageTeachers';
import ManageSubjects from './pages/admin/ManageSubjects';
import ManageClassrooms from './pages/admin/ManageClassrooms';
import ManagePlacements from './pages/admin/ManagePlacements';
import ManageTimetable from './pages/admin/ManageTimetable';
import ManageHostel from './pages/admin/ManageHostel';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentGroups from './pages/student/StudentGroups';
import StudentAttendance from './pages/student/StudentAttendance';
import StudentMarks from './pages/student/StudentMarks';
import StudentClassroom from './pages/student/StudentClassroom';
import StudentTimetable from './pages/student/StudentTimetable';
import StudentPlacement from './pages/student/StudentPlacement';
import StudentHostel from './pages/student/StudentHostel';
import StudentSummary from './pages/student/StudentSummary';
import AIAssistant from './pages/student/AIAssistant';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherAttendance from './pages/teacher/TeacherAttendance';
import TeacherAssignments from './pages/teacher/TeacherAssignments';
import TeacherClassroom from './pages/teacher/TeacherClassroom';
import WardenDashboard from './pages/warden/WardenDashboard';
import ParentVerify from './pages/ParentVerify';

// Add inside <Routes>:
const PR = ({ role, children }) => <ProtectedRoute role={role}>{children}</ProtectedRoute>;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/profile" element={<PR><Profile /></PR>} />

          {/* Super Admin */}
          <Route path="/superadmin" element={<PR role="superadmin"><SuperAdminDashboard /></PR>} />

          {/* Admin */}
          <Route path="/admin" element={<PR role="admin"><AdminDashboard /></PR>} />
          <Route path="/admin/students" element={<PR role="admin"><ManageStudents /></PR>} />
          <Route path="/admin/teachers" element={<PR role="admin"><ManageTeachers /></PR>} />
          <Route path="/admin/subjects" element={<PR role="admin"><ManageSubjects /></PR>} />
          <Route path="/admin/classrooms" element={<PR role="admin"><ManageClassrooms /></PR>} />
          <Route path="/admin/placements" element={<PR role="admin"><ManagePlacements /></PR>} />
          <Route path="/admin/timetable" element={<PR role="admin"><ManageTimetable /></PR>} />
          <Route path="/admin/hostel" element={<PR role="admin"><ManageHostel /></PR>} />

          {/* Student */}
          <Route path="/student" element={<PR role="student"><StudentDashboard /></PR>} />
          <Route path="/student/groups" element={<PR role="student"><StudentGroups /></PR>} />
          <Route path="/student/attendance" element={<PR role="student"><StudentAttendance /></PR>} />
          <Route path="/student/marks" element={<PR role="student"><StudentMarks /></PR>} />
          <Route path="/student/classroom/:id" element={<PR role="student"><StudentClassroom /></PR>} />
          <Route path="/student/timetable" element={<PR role="student"><StudentTimetable /></PR>} />
          <Route path="/student/placement" element={<PR role="student"><StudentPlacement /></PR>} />
          <Route path="/student/hostel" element={<PR role="student"><StudentHostel /></PR>} />
          <Route path="/student/summary" element={<PR role="student"><StudentSummary /></PR>} />
          <Route path="/student/ai" element={<PR role="student"><AIAssistant /></PR>} />

          {/* Teacher */}
          <Route path="/teacher" element={<PR role="teacher"><TeacherDashboard /></PR>} />
          <Route path="/teacher/attendance/:id" element={<PR role="teacher"><TeacherAttendance /></PR>} />
          <Route path="/teacher/assignments" element={<PR role="teacher"><TeacherAssignments /></PR>} />
          <Route path="/teacher/classroom/:id" element={<PR role="teacher"><TeacherClassroom /></PR>} />

          {/* Warden */}
          <Route path="/warden" element={<PR role="warden"><WardenDashboard /></PR>} />

          <Route path="/parent-verify" element={<ParentVerify />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}