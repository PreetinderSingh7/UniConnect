import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [yearTab, setYearTab] = useState(0);
  const [search, setSearch] = useState('');
  const [currentClass, setCurrentClass] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [checkingClass, setCheckingClass] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/teacher/dashboard').then(r => setData(r.data)).catch(() => {});
    checkCurrentClass();
    fetchSchedule();
    const interval = setInterval(checkCurrentClass, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const checkCurrentClass = async () => {
    setCheckingClass(true);
    try {
      const { data } = await api.get('/teacher/current-class');
      setCurrentClass(data);
    } catch { setCurrentClass(null); }
    finally { setCheckingClass(false); }
  };

  const fetchSchedule = async () => {
    try {
      const { data } = await api.get('/timetable/teacher-schedule');
      setSchedule(Array.isArray(data) ? data : []);
    } catch {}
  };

  const goToAttendance = (classroomId, slot, date) => {
    navigate(`/teacher/attendance/${classroomId}`, {
      state: { date: date || new Date().toISOString().split('T')[0], slot }
    });
  };

  const years = data?.classroomList ? [...new Set(data.classroomList.map(c => c.year))].sort() : [];
  const filteredClassrooms = (data?.classroomList || []).filter(c => {
    const matchYear = yearTab === 0 || c.year === yearTab;
    const matchSearch = !search ||
      c.subject?.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.section?.toLowerCase().includes(search.toLowerCase()) ||
      c.name?.toLowerCase().includes(search.toLowerCase());
    return matchYear && matchSearch;
  });
  const grouped = {};
  for (const c of filteredClassrooms) {
    if (!grouped[c.year]) grouped[c.year] = [];
    grouped[c.year].push(c);
  }

  const DAYS_ORDER = { Monday: 0, Tuesday: 1, Wednesday: 2, Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6 };
  const today = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()];

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">

          <div className="dash-header">
            <p className="dash-greeting">Teacher Portal</p>
            <h1 className="dash-name">Welcome, {user?.name?.split(' ')[0]}! 📖</h1>
            <p className="dash-meta">{user?.department || 'Faculty'} · {user?.universityCode}</p>
          </div>

          {/* ── LIVE CLASS BANNER ── */}
          {!checkingClass && currentClass?.hasClass && currentClass?.classroom && (
            <div style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(6,182,212,0.08))', border: '1px solid rgba(16,185,129,0.35)', borderRadius: 14, padding: '18px 22px', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: 'rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>✅</div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--green)' }}>Live: {currentClass.classroom.subject?.name || currentClass.slot?.subject}</div>
                    <span style={{ background: 'var(--red)', color: '#fff', borderRadius: 10, padding: '2px 8px', fontSize: 10, fontWeight: 700, animation: 'pulse 2s infinite' }}>● LIVE</span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>
                    {currentClass.today} · {currentClass.slot?.startTime}–{currentClass.slot?.endTime}
                    {currentClass.slot?.room && ` · Room ${currentClass.slot.room}`} · {currentClass.classroom.students?.length || 0} students
                  </div>
                </div>
              </div>
              <button className="btn btn-success"
                onClick={() => goToAttendance(currentClass.classroom._id, currentClass.slot, new Date().toISOString().split('T')[0])}>
                📋 Take Attendance Now
              </button>
            </div>
          )}

          {/* Stats */}
          <div className="stats-grid" style={{ marginBottom: 24 }}>
            {[
              { icon: '🏛️', label: 'Classrooms', val: data?.classrooms ?? 0, color: 'purple' },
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

          {/* ── TIMETABLE SCHEDULE ── */}
          {schedule.length > 0 && (
            <div className="card" style={{ marginBottom: 20 }}>
              <div className="section-header">
                <div><div className="section-title">📅 My Timetable Schedule</div><div className="section-subtitle">Click a slot to mark attendance for that class</div></div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {schedule.map((slot, i) => {
                  const isToday = slot.day === today;
                  const now = `${String(new Date().getHours()).padStart(2,'0')}:${String(new Date().getMinutes()).padStart(2,'0')}`;
                  const isNow = isToday && now >= slot.startTime && now <= slot.endTime;
                  return (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: isNow ? 'rgba(16,185,129,0.1)' : isToday ? 'rgba(59,130,246,0.06)' : 'var(--glass)', border: `1px solid ${isNow ? 'rgba(16,185,129,0.3)' : isToday ? 'rgba(59,130,246,0.2)' : 'var(--border)'}`, borderRadius: 10, cursor: slot.classroom ? 'pointer' : 'default', transition: 'all 0.2s' }}
                      onClick={() => slot.classroom && goToAttendance(slot.classroom._id, slot, isToday ? new Date().toISOString().split('T')[0] : undefined)}
                      onMouseEnter={e => slot.classroom && (e.currentTarget.style.borderColor = 'var(--blue)')}
                      onMouseLeave={e => e.currentTarget.style.borderColor = isNow ? 'rgba(16,185,129,0.3)' : isToday ? 'rgba(59,130,246,0.2)' : 'var(--border)'}>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <div style={{ width: 44, textAlign: 'center' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: isNow ? 'var(--green)' : isToday ? 'var(--blue)' : 'var(--text3)', textTransform: 'uppercase' }}>{slot.day.slice(0, 3)}</div>
                          {isNow && <div style={{ fontSize: 9, color: 'var(--green)', fontWeight: 700 }}>NOW</div>}
                        </div>
                        <div style={{ width: 1, height: 36, background: 'var(--border)' }} />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>{slot.subject}</div>
                          <div style={{ fontSize: 12, color: 'var(--text3)' }}>{slot.startTime}–{slot.endTime}{slot.room && ` · Room ${slot.room}`} · Year {slot.year}</div>
                        </div>
                      </div>
                      {slot.classroom && (
                        <button className={`btn btn-sm ${isNow ? 'btn-success' : 'btn-secondary'}`}
                          onClick={e => { e.stopPropagation(); goToAttendance(slot.classroom._id, slot, isToday ? new Date().toISOString().split('T')[0] : undefined); }}>
                          {isNow ? '✅ Take Attendance' : '📋 Attendance'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Classrooms */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="section-header">
              <div><div className="section-title">🏛️ My Classrooms</div></div>
              <Link to="/teacher/assignments" className="btn btn-primary btn-sm">+ New Assignment</Link>
            </div>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
              <input className="form-input" style={{ flex: 1, minWidth: 200, maxWidth: 320 }}
                placeholder="🔍 Search..." value={search} onChange={e => setSearch(e.target.value)} />
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => setYearTab(0)} className={`btn btn-sm ${yearTab === 0 ? 'btn-primary' : 'btn-secondary'}`}>All</button>
                {years.map(y => <button key={y} onClick={() => setYearTab(y)} className={`btn btn-sm ${yearTab === y ? 'btn-primary' : 'btn-secondary'}`}>Y{y}</button>)}
              </div>
            </div>

            {filteredClassrooms.length === 0 ? (
              <div className="empty-state"><div className="empty-state-icon">🏛️</div><h3>No classrooms</h3></div>
            ) : Object.keys(grouped).sort().map(yr => (
              <div key={yr} style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--purple2)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1.5 }}>▸ Year {yr}</div>
                <div className="classroom-grid">
                  {grouped[yr].map(c => {
                    const isLive = currentClass?.classroom?._id === c._id;
                    return (
                      <div key={c._id} style={{ background: isLive ? 'rgba(16,185,129,0.08)' : 'var(--glass)', border: `1px solid ${isLive ? 'rgba(16,185,129,0.35)' : 'var(--border)'}`, borderRadius: 'var(--radius)', padding: 18, transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.4)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = isLive ? 'rgba(16,185,129,0.35)' : 'var(--border)'; e.currentTarget.style.transform = 'none'; }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                          <span className="badge badge-purple">Y{c.year}</span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {isLive && <span className="badge badge-green">🔴 Live</span>}
                            {c.section && c.section !== 'General' && <span className="badge badge-cyan">Sec {c.section}</span>}
                          </div>
                        </div>
                        <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>{c.subject?.name || c.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--cyan)', marginBottom: 10, fontFamily: 'monospace' }}>{c.subject?.code}</div>
                        <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 14 }}>
                          <strong style={{ color: 'var(--green)' }}>{c.students?.length || 0}</strong> students {c.session && `· ${c.session}`}
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <Link to={`/teacher/classroom/${c._id}`} className="btn btn-secondary btn-sm">💬 Chat & Marks</Link>
                          <button onClick={() => goToAttendance(c._id, null, new Date().toISOString().split('T')[0])}
                            className={`btn btn-sm ${isLive ? 'btn-success' : 'btn-secondary'}`}>
                            {isLive ? '✅ Attendance' : '📅 Attendance'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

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
                      <div className="activity-sub">{a.classroom?.name}</div>
                    </div>
                    <span className={`badge ${new Date(a.dueDate) < new Date() ? 'badge-red' : 'badge-yellow'}`}>
                      {a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
        </div>
      </div>
    </div>
  );
}