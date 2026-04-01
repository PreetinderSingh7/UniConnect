import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import '../../styles/dashboard.css';

function AttendanceRing({ pct }) {
  const r = 56, c = 2 * Math.PI * r;
  const color = pct >= 75 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444';
  const offset = c - (pct / 100) * c;
  return (
    <div className="attendance-ring-container">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle className="ring-track" cx="70" cy="70" r={r} />
        <circle className="ring-fill" cx="70" cy="70" r={r} stroke={color} strokeDasharray={c} strokeDashoffset={offset} />
      </svg>
      <div className="ring-text">
        <span className="ring-pct" style={{ color }}>{pct}%</span>
        <span className="ring-lbl">Attendance</span>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => { fetchDashboard(); fetchClassrooms(); }, []);

  const fetchDashboard = async () => {
    try { const { data } = await api.get('/student/dashboard'); setData(data); } catch {}
  };
  const fetchClassrooms = async () => {
    try { const { data } = await api.get('/student/classrooms'); setClassrooms(data); } catch {}
  };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="dash-header">
            <p className="dash-greeting">Student Portal</p>
            <h1 className="dash-name">Hey, {user?.name?.split(' ')[0]}! 🌟</h1>
            <p className="dash-meta">Year {user?.year} • {user?.department} • Roll: {user?.rollNumber}</p>
          </div>

          <div className="stats-grid" style={{ marginBottom: 28 }}>
            {[
              { icon: '🏛️', label: 'Classrooms', val: data?.classrooms ?? 0, color: 'purple' },
              { icon: '📅', label: 'Attendance', val: `${data?.attendancePercent ?? 0}%`, color: 'cyan' },
              { icon: '📝', label: 'Assignments', val: data?.assignments?.length ?? 0, color: 'pink' },
              { icon: '🔔', label: 'Notifications', val: data?.notifications?.length ?? 0, color: 'green' },
            ].map(s => (
              <div key={s.label} className="stat-card">
                <div className={`stat-icon ${s.color}`}>{s.icon}</div>
                <div><div className="stat-value">{s.val}</div><div className="stat-label">{s.label}</div></div>
              </div>
            ))}
          </div>

          <div className="grid-2" style={{ marginBottom: 28 }}>
            <div className="card">
              <div className="section-title" style={{ marginBottom: 20 }}>📊 Overall Attendance</div>
              <AttendanceRing pct={Number(data?.attendancePercent ?? 0)} />
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <Link to="/student/attendance" className="btn btn-secondary">View Details →</Link>
              </div>
            </div>

            <div className="card">
              <div className="section-header">
                <div className="section-title">🔔 Notifications</div>
              </div>
              {!data?.notifications?.length ? (
                <div className="empty-state"><div className="empty-state-icon">🔔</div><h3>All caught up!</h3></div>
              ) : (
                <div className="activity-list">
                  {data.notifications.map(n => (
                    <div key={n._id} className="activity-item">
                      <div className="activity-dot" style={{ background: n.type === 'placement' ? 'var(--purple)' : n.type === 'event' ? 'var(--cyan)' : 'var(--green)' }} />
                      <div className="activity-content">
                        <div className="activity-title">{n.title}</div>
                        <div className="activity-sub">{n.message}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Classrooms */}
          <div className="card">
            <div className="section-header">
              <div><div className="section-title">🏛️ My Classrooms</div><div className="section-subtitle">{classrooms.length} enrolled subjects</div></div>
            </div>
            {classrooms.length === 0 ? (
              <div className="empty-state"><div className="empty-state-icon">🏛️</div><h3>No classrooms yet</h3></div>
            ) : (
              <div className="classroom-grid">
                {classrooms.map(c => (
                  <Link key={c._id} to={`/student/classroom/${c._id}`} className="classroom-card">
                    <div style={{ marginBottom: 16 }}>
                      <span className="badge badge-purple">Year {c.year}</span>
                    </div>
                    <div className="classroom-subject">{c.subject?.name}</div>
                    <div className="classroom-teacher">👨‍🏫 {c.teacher?.name || 'No teacher assigned'}</div>
                    <div className="classroom-stats">
                      <div className="classroom-stat"><strong>{c.students?.length || 0}</strong>Students</div>
                      <div className="classroom-stat"><strong style={{ color: 'var(--pink)' }}>{c.subject?.code}</strong>Code</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent Assignments */}
          {data?.assignments?.length > 0 && (
            <div className="card" style={{ marginTop: 20 }}>
              <div className="section-title" style={{ marginBottom: 20 }}>📝 Recent Assignments</div>
              <div className="activity-list">
                {data.assignments.map(a => (
                  <div key={a._id} className="activity-item">
                    <div className="activity-dot" style={{ background: 'var(--yellow)' }} />
                    <div className="activity-content">
                      <div className="activity-title">{a.title}</div>
                      <div className="activity-sub">{a.classroom?.name} • Due: {new Date(a.dueDate).toLocaleDateString()}</div>
                    </div>
                    <span className="badge badge-yellow">Due {new Date(a.dueDate).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}