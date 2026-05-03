import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/sidebar.css';

const superadminLinks = [
  { to: '/superadmin', icon: '🌐', label: 'Platform Overview', end: true },
  { to: '/profile', icon: '👤', label: 'Profile' },
];

const adminLinks = [
  { to: '/admin', icon: '⬡', label: 'Dashboard', end: true },
  { to: '/admin/students', icon: '👥', label: 'Students' },
  { to: '/admin/teachers', icon: '👨‍🏫', label: 'Teachers' },
  { to: '/admin/subjects', icon: '📚', label: 'Subjects' },
  { to: '/admin/classrooms', icon: '🏛️', label: 'Classrooms' },
  { to: '/admin/placements', icon: '💼', label: 'Placements' },
  { to: '/admin/timetable', icon: '📅', label: 'Timetable' },
  { to: '/admin/hostel', icon: '🏠', label: 'Hostel' },
  { to: '/profile', icon: '👤', label: 'Profile' },
];

const studentLinks = [
  { to: '/student', icon: '⬡', label: 'Dashboard', end: true },
  { to: '/student/summary', icon: '🧠', label: 'AI Summary' },
  { to: '/student/groups', icon: '💬', label: 'My Groups' },
  { to: '/student/attendance', icon: '📅', label: 'Attendance' },
  { to: '/student/marks', icon: '📊', label: 'Marks' },
  { to: '/student/timetable', icon: '🗓️', label: 'Timetable' },
  { to: '/student/placement', icon: '💼', label: 'Placements' },
  { to: '/student/hostel', icon: '🏠', label: 'Hostel' },
  { to: '/student/ai', icon: '🤖', label: 'AI Assistant' },
  { to: '/profile', icon: '👤', label: 'Profile' },
];

const teacherLinks = [
  { to: '/teacher', icon: '⬡', label: 'Dashboard', end: true },
  { to: '/teacher/assignments', icon: '📝', label: 'Assignments' },
  { to: '/profile', icon: '👤', label: 'Profile' },
];

const wardenLinks = [
  { to: '/warden', icon: '⬡', label: 'Dashboard', end: true },
  { to: '/profile', icon: '👤', label: 'Profile' },
];

const LINKS = {
  superadmin: superadminLinks,
  admin: adminLinks,
  student: studentLinks,
  teacher: teacherLinks,
  warden: wardenLinks,
};

export default function Sidebar({ mobileOpen, setMobileOpen }) {
  const { user, university, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;
  const links = LINKS[user.role] || [];

  const roleLabel = {
    superadmin: 'Super Admin',
    admin: 'Admin',
    teacher: 'Teacher',
    student: 'Student',
    warden: 'Hostel Warden',
  }[user.role] || user.role;

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">🎓</div>
          <div className="logo-text">
            <span className="logo-name">UniConnect</span>
            <span className="logo-uni">
              {user.role === 'warden' ? 'Hostel Management' :
               user.role === 'superadmin' ? 'Platform Admin' :
               university?.name || 'University'}
            </span>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar" style={{ overflow: 'hidden' }}>
            {user.avatar
              ? <img src={user.avatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 12 }} />
              : user.name.charAt(0).toUpperCase()}
          </div>
          <div className="user-info">
            <p className="user-name">{user.name}</p>
            <p className="user-role">{roleLabel}</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="nav-icon">{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="uni-code-badge">
            {user.role === 'warden' ? '🏠 WARDEN' :
             user.role === 'superadmin' ? 'SUPER' :
             university?.code || 'UNI'}
          </div>
          <button className="logout-btn" onClick={() => { logout(); navigate('/login'); }}>
            <span>⏻</span> Logout
          </button>
        </div>
      </aside>
    </>
  );
}