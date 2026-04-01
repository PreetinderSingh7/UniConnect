import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';

export default function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [yearTab, setYearTab] = useState(0);
  const [search, setSearch] = useState('');
  const { user } = useAuth();

  useEffect(() => { api.get('/teacher/dashboard').then(r => setData(r.data)).catch(() => {}); }, []);

  const years = data?.classroomList ? [...new Set(data.classroomList.map(c => c.year))].sort() : [];

  const filteredClassrooms = (data?.classroomList || []).filter(c => {
    const matchYear = yearTab === 0 || c.year === yearTab;
    const matchSearch = !search ||
      c.subject?.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.section?.toLowerCase().includes(search.toLowerCase()) ||
      c.name?.toLowerCase().includes(search.toLowerCase());
    return matchYear && matchSearch;
  });

  // Group by year then section
  const grouped = {};
  for (const c of filteredClassrooms) {
    const key = c.year;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(c);
  }

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="dash-header">
            <p className="dash-greeting">Teacher Portal</p>
            <h1 className="dash-name">Welcome, {user?.name?.split(' ')[0]}! 📖</h1>
            <p className="dash-meta">{user?.department || 'Faculty'} • {user?.universityCode}</p>
          </div>

          {/* Stats */}
          <div className="stats-grid" style={{ marginBottom: 28 }}>
            {[
              { icon: '🏛️', label: 'My Classrooms', val: data?.classrooms ?? 0, color: 'purple' },
              { icon: '👥', label: 'Total Students', val: data?.totalStudents ?? 0, color: 'cyan' },
              { icon: '📝', label: 'Assignments', val: data?.assignments?.length ?? 0, color: 'pink' },
              { icon: '📅', label: 'Active Years', val: years.length, color: 'green' },
            ].map(s => (
              <div key={s.label} className="stat-card">
                <div className={`stat-icon ${s.color}`}>{s.icon}</div>
                <div><div className="stat-value">{s.val}</div><div className="stat-label">{s.label}</div></div>
              </div>
            ))}
          </div>

          {/* Classrooms Section */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="section-header">
              <div><div className="section-title">🏛️ My Classrooms</div><div className="section-subtitle">Organized by year & section</div></div>
              <Link to="/teacher/assignments" className="btn btn-primary btn-sm">+ New Assignment</Link>
            </div>

            {/* Search + Year Tabs */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
              <input className="form-input" style={{ flex: 1, minWidth: 200, maxWidth: 320 }}
                placeholder="🔍 Search subject, section..." value={search} onChange={e => setSearch(e.target.value)} />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button onClick={() => setYearTab(0)} className={`btn btn-sm ${yearTab === 0 ? 'btn-primary' : 'btn-secondary'}`}>All</button>
                {years.map(y => (
                  <button key={y} onClick={() => setYearTab(y)} className={`btn btn-sm ${yearTab === y ? 'btn-primary' : 'btn-secondary'}`}>
                    Year {y}
                  </button>
                ))}
              </div>
            </div>

            {!data?.classroomList?.length ? (
              <div className="empty-state">
                <div className="empty-state-icon">🏛️</div>
                <h3>No classrooms assigned yet</h3>
                <p style={{ color: 'var(--text3)', fontSize: 13 }}>Contact admin to get assigned to classrooms, or register with year & section assignments.</p>
              </div>
            ) : filteredClassrooms.length === 0 ? (
              <div className="empty-state"><div className="empty-state-icon">🔍</div><h3>No classrooms match your search</h3></div>
            ) : (
              Object.keys(grouped).sort().map(yr => (
                <div key={yr} style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--purple2)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
                    ▸ Year {yr}
                  </div>
                  <div className="classroom-grid">
                    {grouped[yr].map(c => (
                      <div key={c._id} style={{ background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 18, transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(124,58,237,0.4)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                          <span className="badge badge-purple">Year {c.year}</span>
                          {c.section && c.section !== 'General' && <span className="badge badge-cyan">Sec {c.section}</span>}
                        </div>
                        <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>{c.subject?.name || c.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--cyan)', marginBottom: 12, fontFamily: 'monospace' }}>{c.subject?.code}</div>
                        <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 14 }}>
                          <strong style={{ color: 'var(--green)' }}>{c.students?.length || 0}</strong> students
                          {c.session && <span style={{ marginLeft: 8 }}>• {c.session}</span>}
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <Link to={`/teacher/classroom/${c._id}`} className="btn btn-secondary btn-sm">💬 Chat & Marks</Link>
                          <Link to={`/teacher/attendance/${c._id}`} className="btn btn-success btn-sm">📅 Attendance</Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Recent Assignments */}
          {data?.assignments?.length > 0 && (
            <div className="card">
              <div className="section-header">
                <div className="section-title">📝 Recent Assignments</div>
                <Link to="/teacher/assignments" className="btn btn-secondary btn-sm">View All</Link>
              </div>
              <div className="activity-list">
                {data.assignments.map(a => (
                  <div key={a._id} className="activity-item">
                    <div className="activity-dot" style={{ background: new Date(a.dueDate) < new Date() ? 'var(--red)' : 'var(--yellow)' }} />
                    <div className="activity-content">
                      <div className="activity-title">{a.title}</div>
                      <div className="activity-sub">{a.classroom?.name} • Year {a.classroom?.year} {a.classroom?.section && `Sec ${a.classroom.section}`}</div>
                    </div>
                    <span className={`badge ${new Date(a.dueDate) < new Date() ? 'badge-red' : 'badge-yellow'}`}>
                      {new Date(a.dueDate).toLocaleDateString()}
                    </span>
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