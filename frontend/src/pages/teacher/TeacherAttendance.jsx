import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

const SC = {
  present: { bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.4)', color: '#34d399', label: 'P' },
  absent:  { bg: 'rgba(239,68,68,0.15)',  border: 'rgba(239,68,68,0.4)',  color: '#f87171', label: 'A' },
  late:    { bg: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.4)', color: '#fbbf24', label: 'L' },
};

export default function TeacherAttendance() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const prefDate = location.state?.date || new Date().toISOString().split('T')[0];
  const prefSlot = location.state?.slot || null;

  const [classroom, setClassroom] = useState(null);
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(prefDate);
  const [attendance, setAttendance] = useState({});
  const [tab, setTab] = useState('mark');
  const [summary, setSummary] = useState([]);
  const [history, setHistory] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [timetableSlot, setTimetableSlot] = useState(prefSlot);
  const [existingRecord, setExistingRecord] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [classActive, setClassActive] = useState(false);

  // Live clock
  useEffect(() => {
    const update = () => {
      const now = new Date();
      const t = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
      setCurrentTime(t);
      // Check if current time is within timetable slot
      if (prefSlot?.startTime && prefSlot?.endTime) {
        const ct = t.slice(0, 5);
        setClassActive(ct >= prefSlot.startTime && ct <= prefSlot.endTime);
      }
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [prefSlot]);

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
      let list = data.students || [];
      if (!list.length) {
        try {
          const r = await api.get(`/marks/${id}`);
          if (Array.isArray(r.data) && r.data.length) list = r.data.map(m => m.student).filter(Boolean);
        } catch {}
      }
      if (!list.length) {
        try {
          const r = await api.get(`/attendance/${id}/summary`);
          if (Array.isArray(r.data) && r.data.length) list = r.data.map(s => s.student).filter(Boolean);
        } catch {}
      }
      // Sort by roll number
      list.sort((a, b) => (a.rollNumber || '').localeCompare(b.rollNumber || '', undefined, { numeric: true }));
      setStudents(list);
      const init = {};
      for (const s of list) init[String(s._id || s)] = 'present';
      setAttendance(init);
    } catch { toast.error('Failed to load classroom'); }
    finally { setLoadingStudents(false); }
  };

  const fetchAttendanceForDate = async () => {
    try {
      const { data } = await api.get(`/attendance/${id}?date=${date}`);
      if (Array.isArray(data) && data.length) {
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
    }
  };

  const fetchSummary = async () => {
    try {
      const { data } = await api.get(`/attendance/${id}/summary`);
      setSummary(Array.isArray(data) ? data : []);
    } catch { setSummary([]); }
  };

  const fetchHistory = async () => {
    try {
      const { data } = await api.get(`/attendance/${id}`);
      const grouped = {};
      for (const r of (Array.isArray(data) ? data : [])) {
        const d = new Date(r.date).toISOString().split('T')[0];
        if (!grouped[d]) grouped[d] = { present: 0, absent: 0, late: 0, total: 0, timetableSlot: r.timetableSlot || '' };
        grouped[d].total++;
        grouped[d][r.status] = (grouped[d][r.status] || 0) + 1;
      }
      setHistory(Object.entries(grouped).map(([d, s]) => ({ date: d, ...s })).sort((a, b) => b.date.localeCompare(a.date)));
    } catch { setHistory([]); }
  };

  const setStatus = (sid, status) => setAttendance(prev => ({ ...prev, [String(sid)]: status }));

  const setAll = (status) => {
    const u = {};
    for (const s of filteredStudents) u[String(s._id || s)] = status;
    setAttendance(prev => ({ ...prev, ...u }));
    toast.success(`All visible students marked ${status}`);
  };

  const saveAttendance = async () => {
    if (!students.length) return toast.error('No students');
    setSaving(true);
    try {
      const now = new Date();
      const records = students.map(s => ({
        studentId: String(s._id || s),
        status: attendance[String(s._id || s)] || 'absent',
      }));

      await api.post(`/attendance/${id}`, {
        date,
        records,
        classStartTime: timetableSlot?.startTime || '',
        classEndTime: timetableSlot?.endTime || '',
        timetableSlot: timetableSlot ? `${timetableSlot.subject} - ${timetableSlot.day} ${timetableSlot.startTime}-${timetableSlot.endTime}` : '',
      });

      toast.success(`${existingRecord ? 'Updated' : 'Saved'} attendance · ${records.length} students · ${now.toLocaleTimeString()}`);
      setExistingRecord(true);
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to save'); }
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
  const rate = students.length > 0 ? Math.round((stats.present / students.length) * 100) : 0;

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar title="Attendance" setMobileOpen={setMobileOpen} />
        <div className="page-body">

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <button onClick={() => navigate(`/teacher/classroom/${id}`)}
              style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 20 }}>←</button>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 22, fontWeight: 900 }}>{classroom?.subject?.name || 'Attendance'}</div>
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>
                Year {classroom?.year}{classroom?.section && classroom.section !== 'General' ? ` · Sec ${classroom.section}` : ''} · {students.length} students
              </div>
            </div>
            {/* Live Clock */}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontFamily: 'Space Grotesk', fontWeight: 900, fontSize: 20, color: classActive ? 'var(--green)' : 'var(--text)' }}>
                {currentTime}
              </div>
              {timetableSlot && (
                <div style={{ fontSize: 11, color: classActive ? 'var(--green)' : 'var(--text3)', fontWeight: 600 }}>
                  {classActive ? '🟢 Class Active' : `${timetableSlot.startTime}–${timetableSlot.endTime}`}
                </div>
              )}
            </div>
          </div>

          {/* Timetable slot banner */}
          {timetableSlot && (
            <div style={{ background: classActive ? 'rgba(16,185,129,0.1)' : 'rgba(59,130,246,0.08)', border: `1px solid ${classActive ? 'rgba(16,185,129,0.3)' : 'rgba(59,130,246,0.2)'}`, borderRadius: 12, padding: '12px 18px', marginBottom: 18, display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span style={{ fontSize: 20 }}>{classActive ? '🟢' : '📋'}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: classActive ? 'var(--green)' : 'var(--text)' }}>
                    {classActive ? 'Class in Progress' : 'Timetable Class'}: {timetableSlot.subject}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                    {timetableSlot.day} · {timetableSlot.startTime}–{timetableSlot.endTime}
                    {timetableSlot.room && ` · Room ${timetableSlot.room}`}
                  </div>
                </div>
              </div>
              {classActive && (
                <div style={{ padding: '4px 12px', background: 'var(--green)', color: '#fff', borderRadius: 20, fontSize: 11, fontWeight: 800 }}>
                  ● LIVE
                </div>
              )}
            </div>
          )}

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 4, background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 10, padding: 4, marginBottom: 20, width: 'fit-content' }}>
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
              <div className="card" style={{ marginBottom: 18, padding: 18 }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 0.7, display: 'block', marginBottom: 5 }}>
                      Date {existingRecord && <span style={{ color: 'var(--yellow)', textTransform: 'none' }}>✏️ editing existing</span>}
                    </label>
                    <input type="date" className="form-input" value={date} onChange={e => setDate(e.target.value)} style={{ maxWidth: 190 }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 0.7, display: 'block', marginBottom: 5 }}>Search (Roll/Name)</label>
                    <input className="form-input" placeholder="🔍 Search..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ maxWidth: 200 }} />
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button className="btn btn-success btn-sm" onClick={() => setAll('present')}>✓ All Present</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setAll('absent')}>✗ All Absent</button>
                    <button className="btn btn-warning btn-sm" onClick={() => setAll('late')}>⏰ All Late</button>
                  </div>
                </div>

                {/* Stats row */}
                <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                  {[['✓ Present', stats.present, 'var(--green)'], ['✗ Absent', stats.absent, 'var(--red)'], ['⏰ Late', stats.late, 'var(--yellow)']].map(([l, v, c]) => (
                    <div key={l} style={{ padding: '8px 14px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
                      <div style={{ fontWeight: 900, fontSize: 18, fontFamily: 'Space Grotesk', color: c }}>{v}</div>
                      <div style={{ fontSize: 12, color: 'var(--text3)' }}>{l}</div>
                    </div>
                  ))}
                  <div style={{ padding: '8px 14px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 10 }}>
                    <div style={{ fontWeight: 900, fontSize: 18, fontFamily: 'Space Grotesk', color: rate >= 75 ? 'var(--green)' : rate >= 60 ? 'var(--yellow)' : 'var(--red)' }}>{rate}%</div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>Rate</div>
                  </div>
                  {timetableSlot && (
                    <div style={{ padding: '8px 14px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 10 }}>
                      <div style={{ fontSize: 12, color: 'var(--blue)', fontWeight: 700 }}>⏰ {timetableSlot.startTime}–{timetableSlot.endTime}</div>
                      <div style={{ fontSize: 11, color: 'var(--text3)' }}>Scheduled slot</div>
                    </div>
                  )}
                </div>
              </div>

              {loadingStudents ? (
                <div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading students...</p></div>
              ) : students.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">👥</div><h3>No Students Found</h3></div>
              ) : (
                <>
                  {/* Roll number sorted student list */}
                  <div style={{ marginBottom: 10, fontSize: 12, color: 'var(--text3)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Showing {filteredStudents.length} of {students.length} students · Sorted by Roll No.</span>
                    {timetableSlot && <span style={{ color: classActive ? 'var(--green)' : 'var(--text3)' }}>🕐 Marked at: {currentTime}</span>}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10, marginBottom: 90 }}>
                    {filteredStudents.map((s, i) => {
                      const sid = String(s._id || s);
                      const status = attendance[sid] || 'present';
                      const sc = SC[status];
                      const rollNum = s.rollNumber || `#${i + 1}`;
                      return (
                        <div key={sid} style={{ background: sc.bg, border: `1px solid ${sc.border}`, borderRadius: 12, padding: '11px 14px', display: 'flex', alignItems: 'center', gap: 12, transition: 'all 0.15s' }}>
                          {/* Roll number badge */}
                          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--bg2)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, textAlign: 'center' }}>
                            {s.avatar
                              ? <img src={s.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 9 }} />
                              : <div>
                                  <div style={{ fontSize: 9, color: 'var(--text3)', lineHeight: 1 }}>Roll</div>
                                  <div style={{ fontSize: 12, fontWeight: 800, fontFamily: 'Space Grotesk', color: 'var(--text)' }}>{rollNum.slice(-4)}</div>
                                </div>
                            }
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--text3)' }}>{s.rollNumber || '—'}{s.section ? ` · ${s.section}` : ''}</div>
                          </div>
                          <div style={{ display: 'flex', gap: 3 }}>
                            {['present', 'absent', 'late'].map(st => (
                              <button key={st} onClick={() => setStatus(sid, st)}
                                style={{ width: 30, height: 30, borderRadius: 8, border: `1px solid ${status === st ? SC[st].border : 'var(--border)'}`, background: status === st ? SC[st].bg : 'var(--glass)', color: status === st ? SC[st].color : 'var(--text3)', fontWeight: 800, fontSize: 11, cursor: 'pointer', transition: 'all 0.1s' }}>
                                {SC[st].label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ position: 'sticky', bottom: 0, padding: '12px 0', background: 'linear-gradient(transparent, var(--bg) 40%)' }}>
                    <button className="btn btn-primary" style={{ width: '100%', padding: 14, fontSize: 15 }}
                      onClick={saveAttendance} disabled={saving}>
                      {saving ? '💾 Saving...' : `${existingRecord ? '✏️ Update' : '💾 Save'} · ${date} · ${students.length} students${timetableSlot ? ` · ${timetableSlot.subject}` : ''}`}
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
              ) : (
                <div>
                  <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 14 }}>Sorted by roll number · {summary.length} students</div>
                  {summary.map((s, i) => {
                    const pct = parseFloat(s.percentage) || 0;
                    const color = pct >= 75 ? 'var(--green)' : pct >= 60 ? 'var(--yellow)' : 'var(--red)';
                    return (
                      <div key={i} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 18px', marginBottom: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', overflow: 'hidden', fontSize: 13 }}>
                              {s.student?.avatar ? <img src={s.student.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : s.student?.name?.charAt(0)}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 14 }}>{s.student?.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--text3)' }}>{s.student?.rollNumber}</div>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontFamily: 'Space Grotesk', fontWeight: 900, fontSize: 20, color }}>{pct}%</div>
                            <div style={{ fontSize: 11, color: 'var(--text3)' }}>{s.present}P · {s.absent}A · {s.late}L · {s.total} total</div>
                          </div>
                        </div>
                        <div style={{ height: 5, background: 'var(--bg3)', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width 0.6s' }} />
                        </div>
                        {pct < 75 && <div style={{ marginTop: 5, fontSize: 11, color: 'var(--red)' }}>⚠️ Below 75% — needs {Math.max(0, Math.ceil((0.75 * s.total - s.present) / 0.25))} more classes</div>}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── HISTORY TAB ── */}
          {tab === 'history' && (
            <>
              <div style={{ marginBottom: 14, fontSize: 13, color: 'var(--text3)' }}>Click a date to edit that day's attendance</div>
              {history.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">📅</div><h3>No history yet</h3></div>
              ) : history.map((h, i) => {
                const r = h.total > 0 ? Math.round((h.present / h.total) * 100) : 0;
                const color = r >= 75 ? 'var(--green)' : r >= 60 ? 'var(--yellow)' : 'var(--red)';
                return (
                  <div key={i} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 12, padding: '14px 18px', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', transition: 'all 0.2s' }}
                    onClick={() => { setDate(h.date); setTab('mark'); }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--blue)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{new Date(h.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}</div>
                      <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3 }}>
                        {h.present}P · {h.absent}A · {h.late}L · {h.total} students
                        {h.timetableSlot && <span style={{ marginLeft: 8, color: 'var(--blue)' }}>· {h.timetableSlot}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <div style={{ fontFamily: 'Space Grotesk', fontWeight: 900, fontSize: 20, color }}>{r}%</div>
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