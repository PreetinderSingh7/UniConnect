import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  present: { bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.4)', color: '#34d399', label: 'P' },
  absent:  { bg: 'rgba(239,68,68,0.15)',  border: 'rgba(239,68,68,0.4)',  color: '#f87171', label: 'A' },
  late:    { bg: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.4)', color: '#fbbf24', label: 'L' },
};

export default function TeacherAttendance() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // Support pre-filling date from timetable slot via navigation state
  const prefilledDate = location.state?.date || new Date().toISOString().split('T')[0];
  const prefilledSlot = location.state?.slot || null;

  const [classroom, setClassroom] = useState(null);
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(prefilledDate);
  const [attendance, setAttendance] = useState({});
  const [tab, setTab] = useState('mark');
  const [summary, setSummary] = useState([]);
  const [history, setHistory] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingAtt, setLoadingAtt] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [timetableSlot, setTimetableSlot] = useState(prefilledSlot);
  const [existingRecord, setExistingRecord] = useState(false);

  useEffect(() => { fetchClassroom(); }, [id]);
  useEffect(() => { if (students.length) fetchAttendanceForDate(); }, [date, students]);
  useEffect(() => {
    if (tab === 'summary') fetchSummary();
    if (tab === 'history') fetchHistory();
  }, [tab]);

  const fetchClassroom = async () => {
    setLoadingStudents(true);
    try {
      const { data } = await api.get(`/classroom/${id}/details`);
      setClassroom(data);

      let studentList = data.students || [];
      if (!studentList.length) {
        try {
          const mRes = await api.get(`/marks/${id}`);
          if (Array.isArray(mRes.data) && mRes.data.length > 0) {
            studentList = mRes.data.map(m => m.student).filter(Boolean);
          }
        } catch {}
      }
      if (!studentList.length) {
        try {
          const sRes = await api.get(`/attendance/${id}/summary`);
          if (Array.isArray(sRes.data) && sRes.data.length > 0) {
            studentList = sRes.data.map(s => s.student).filter(Boolean);
          }
        } catch {}
      }

      setStudents(studentList);
      const init = {};
      for (const s of studentList) init[String(s._id || s)] = 'present';
      setAttendance(init);
    } catch { toast.error('Failed to load classroom'); }
    finally { setLoadingStudents(false); }
  };

  const fetchAttendanceForDate = async () => {
    setLoadingAtt(true);
    try {
      const { data } = await api.get(`/attendance/${id}?date=${date}`);
      if (Array.isArray(data) && data.length > 0) {
        setExistingRecord(true);
        const map = {};
        for (const r of data) map[String(r.student?._id || r.student)] = r.status;
        const merged = {};
        for (const s of students) {
          const sid = String(s._id || s);
          merged[sid] = map[sid] || 'present';
        }
        setAttendance(merged);
      } else {
        setExistingRecord(false);
        const init = {};
        for (const s of students) init[String(s._id || s)] = 'present';
        setAttendance(init);
      }
    } catch {
      const init = {};
      for (const s of students) init[String(s._id || s)] = 'present';
      setAttendance(init);
    } finally { setLoadingAtt(false); }
  };

  const fetchSummary = async () => {
    try {
      const { data } = await api.get(`/attendance/${id}/summary`);
      setSummary(Array.isArray(data) ? data : []);
    } catch { setSummary([]); }
  };

  const fetchHistory = async () => {
    try {
      // Get last 30 days of attendance records
      const { data } = await api.get(`/attendance/${id}`);
      // Group by date
      const grouped = {};
      for (const r of (Array.isArray(data) ? data : [])) {
        const d = new Date(r.date).toISOString().split('T')[0];
        if (!grouped[d]) grouped[d] = { present: 0, absent: 0, late: 0, total: 0 };
        grouped[d].total++;
        grouped[d][r.status] = (grouped[d][r.status] || 0) + 1;
      }
      const sorted = Object.entries(grouped)
        .map(([date, stats]) => ({ date, ...stats }))
        .sort((a, b) => b.date.localeCompare(a.date));
      setHistory(sorted);
    } catch { setHistory([]); }
  };

  const setStatus = (sid, status) => setAttendance(prev => ({ ...prev, [String(sid)]: status }));
  const setAll = (status) => {
    const u = {};
    for (const s of filteredStudents) u[String(s._id || s)] = status;
    setAttendance(prev => ({ ...prev, ...u }));
    toast.success(`All marked as ${status}`);
  };

  const saveAttendance = async () => {
    if (!students.length) return toast.error('No students');
    setSaving(true);
    try {
      const records = students.map(s => ({ studentId: String(s._id || s), status: attendance[String(s._id || s)] || 'absent' }));
      await api.post(`/attendance/${id}`, { date, records });
      toast.success(`${existingRecord ? 'Updated' : 'Saved'} attendance for ${records.length} students!`);
      setExistingRecord(true);
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const filteredStudents = students.filter(s => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return s.name?.toLowerCase().includes(q) || s.rollNumber?.toLowerCase().includes(q) || s.section?.toLowerCase().includes(q);
  });

  const stats = {
    present: Object.values(attendance).filter(s => s === 'present').length,
    absent: Object.values(attendance).filter(s => s === 'absent').length,
    late: Object.values(attendance).filter(s => s === 'late').length,
  };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar title="Attendance" setMobileOpen={setMobileOpen} />
        <div className="page-body">

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
            <button onClick={() => navigate(`/teacher/classroom/${id}`)}
              style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 20 }}>←</button>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 22, fontWeight: 900 }}>{classroom?.subject?.name || 'Attendance'}</div>
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>
                Year {classroom?.year} {classroom?.section !== 'General' ? `· Sec ${classroom?.section}` : ''} · {students.length} students
              </div>
            </div>
            {timetableSlot && (
              <div style={{ padding: '8px 14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 10, fontSize: 13 }}>
                <div style={{ fontWeight: 700, color: 'var(--green)' }}>📅 {timetableSlot.day} Slot</div>
                <div style={{ color: 'var(--text3)' }}>{timetableSlot.startTime} – {timetableSlot.endTime}</div>
              </div>
            )}
          </div>

          {/* Timetable slot info banner */}
          {timetableSlot && (
            <div style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 12, padding: '12px 18px', marginBottom: 20, display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 20 }}>📋</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Timetable-based Attendance</div>
                <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                  {timetableSlot.subject} · {timetableSlot.day} {timetableSlot.startTime}–{timetableSlot.endTime}
                  {timetableSlot.room && ` · Room ${timetableSlot.room}`}
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 4, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 10, padding: 4, marginBottom: 24, width: 'fit-content' }}>
            {[['mark', '✅ Mark'], ['summary', '📊 Summary'], ['history', '📅 History']].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                style={{ padding: '9px 18px', borderRadius: 8, border: tab === k ? '1px solid var(--border)' : 'none', background: tab === k ? 'var(--card)' : 'transparent', color: tab === k ? 'var(--text)' : 'var(--text3)', fontWeight: 600, fontSize: 13, cursor: 'pointer', fontFamily: 'Inter' }}>
                {l}
              </button>
            ))}
          </div>

          {/* ── MARK TAB ── */}
          {tab === 'mark' && (
            <>
              <div className="card" style={{ marginBottom: 20, padding: 20 }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 0.7, display: 'block', marginBottom: 6 }}>
                      Date {existingRecord && <span style={{ color: 'var(--yellow)', marginLeft: 6 }}>✏️ Editing existing record</span>}
                    </label>
                    <input type="date" className="form-input" value={date} onChange={e => setDate(e.target.value)} style={{ maxWidth: 200 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 0.7, display: 'block', marginBottom: 6 }}>Search</label>
                    <input className="form-input" placeholder="🔍 Search students..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ maxWidth: 220 }} />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-success btn-sm" onClick={() => setAll('present')}>✓ All Present</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setAll('absent')}>✗ All Absent</button>
                    <button className="btn btn-warning btn-sm" onClick={() => setAll('late')}>⏰ All Late</button>
                  </div>
                </div>

                {/* Stats */}
                <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
                  {[['Present', stats.present, 'var(--green)'], ['Absent', stats.absent, 'var(--red)'], ['Late', stats.late, 'var(--yellow)']].map(([l, v, c]) => (
                    <div key={l} style={{ padding: '8px 16px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
                      <div style={{ fontWeight: 900, fontSize: 20, fontFamily: 'Space Grotesk', color: c }}>{v}</div>
                      <div style={{ fontSize: 12, color: 'var(--text3)' }}>{l}</div>
                    </div>
                  ))}
                  <div style={{ padding: '8px 16px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 10 }}>
                    <div style={{ fontWeight: 900, fontSize: 20, fontFamily: 'Space Grotesk' }}>
                      {students.length > 0 ? Math.round((stats.present / students.length) * 100) : 0}%
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>Rate</div>
                  </div>
                </div>
              </div>

              {loadingStudents ? (
                <div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading students...</p></div>
              ) : students.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">👥</div><h3>No Students Found</h3></div>
              ) : (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10, marginBottom: 80 }}>
                    {filteredStudents.map((s, i) => {
                      const sid = String(s._id || s);
                      const status = attendance[sid] || 'present';
                      const sc = STATUS_COLORS[status];
                      return (
                        <div key={sid} style={{ background: sc.bg, border: `1px solid ${sc.border}`, borderRadius: 12, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12, transition: 'all 0.15s' }}>
                          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', fontSize: 14, flexShrink: 0, overflow: 'hidden' }}>
                            {s.avatar ? <img src={s.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : s.name?.charAt(0) || (i + 1)}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text3)' }}>{s.rollNumber || ''}{s.section ? ` · ${s.section}` : ''}</div>
                          </div>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {['present', 'absent', 'late'].map(st => (
                              <button key={st} onClick={() => setStatus(sid, st)}
                                style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${status === st ? STATUS_COLORS[st].border : 'var(--border)'}`, background: status === st ? STATUS_COLORS[st].bg : 'var(--glass)', color: status === st ? STATUS_COLORS[st].color : 'var(--text3)', fontWeight: 800, fontSize: 12, cursor: 'pointer', transition: 'all 0.15s' }}>
                                {STATUS_COLORS[st].label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Sticky save */}
                  <div style={{ position: 'sticky', bottom: 0, padding: '14px 0', background: 'linear-gradient(transparent, var(--bg) 40%)' }}>
                    <button className="btn btn-primary" style={{ width: '100%', padding: 14, fontSize: 15 }}
                      onClick={saveAttendance} disabled={saving}>
                      {saving ? '💾 Saving...' : `${existingRecord ? '✏️ Update' : '💾 Save'} Attendance · ${date} · ${students.length} students`}
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {/* ── SUMMARY TAB ── */}
          {tab === 'summary' && (
            <>
              {summary.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">📊</div><h3>No records yet</h3></div>
              ) : summary.sort((a, b) => b.percentage - a.percentage).map((s, i) => {
                const pct = parseFloat(s.percentage) || 0;
                const color = pct >= 75 ? 'var(--green)' : pct >= 60 ? 'var(--yellow)' : 'var(--red)';
                return (
                  <div key={i} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 20px', marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', overflow: 'hidden' }}>
                          {s.student?.avatar ? <img src={s.student.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : s.student?.name?.charAt(0)}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{s.student?.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text3)' }}>{s.student?.rollNumber}</div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontFamily: 'Space Grotesk', fontWeight: 900, fontSize: 22, color }}>{pct}%</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)' }}>{s.present}/{s.total}</div>
                      </div>
                    </div>
                    <div style={{ height: 6, background: 'var(--bg3)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width 0.6s' }} />
                    </div>
                    {pct < 75 && <div style={{ marginTop: 6, fontSize: 12, color: 'var(--red)' }}>⚠️ Below 75%</div>}
                  </div>
                );
              })}
            </>
          )}

          {/* ── HISTORY TAB ── */}
          {tab === 'history' && (
            <>
              <div style={{ marginBottom: 16, fontSize: 13, color: 'var(--text3)' }}>
                Click on a date to edit that day's attendance
              </div>
              {history.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">📅</div><h3>No history yet</h3></div>
              ) : history.map((h, i) => {
                const rate = h.total > 0 ? Math.round((h.present / h.total) * 100) : 0;
                const color = rate >= 75 ? 'var(--green)' : rate >= 60 ? 'var(--yellow)' : 'var(--red)';
                return (
                  <div key={i} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 18px', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', transition: 'all 0.2s' }}
                    onClick={() => { setDate(h.date); setTab('mark'); }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--blue)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{new Date(h.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}</div>
                      <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3 }}>
                        {h.present} present · {h.absent} absent · {h.late} late
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <div style={{ fontFamily: 'Space Grotesk', fontWeight: 900, fontSize: 20, color }}>{rate}%</div>
                      <button className="btn btn-secondary btn-sm">✏️ Edit</button>
                    </div>
                  </div>
                );
              })}
            </>
          )}

        </div>
      </div>
    </div>
  );
}