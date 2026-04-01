import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

export default function TeacherAttendance() {
  const { id } = useParams();
  const [classroom, setClassroom] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tab, setTab] = useState('mark'); // mark | summary
  const [summary, setSummary] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => { fetchData(); }, [id]);
  useEffect(() => { if (tab === 'mark') fetchExistingAttendance(); }, [selectedDate, students]);
  useEffect(() => { if (tab === 'summary') fetchSummary(); }, [tab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Get classroom info
      const { data: classroomData } = await api.get(`/teacher/classrooms`);
      const found = classroomData.find(c => c._id === id);
      setClassroom(found);

      // Get students via marks endpoint (which has the fixed student query)
      const { data: marksData } = await api.get(`/marks/${id}`);
      const studs = marksData.students || [];
      setStudents(studs.map(item => item.student || item));
    } catch (e) {
      toast.error('Failed to load classroom');
    } finally { setLoading(false); }
  };

  const fetchExistingAttendance = async () => {
    if (!students.length) return;
    try {
      const { data } = await api.get(`/attendance/${id}?date=${selectedDate}`);
      const map = {};
      for (const r of data) {
        map[String(r.student?._id || r.student)] = r.status;
      }
      // Default remaining to 'present'
      const newMap = {};
      for (const s of students) {
        newMap[String(s._id)] = map[String(s._id)] || 'present';
      }
      setAttendance(newMap);
    } catch {
      // Default all to present
      const map = {};
      for (const s of students) map[String(s._id)] = 'present';
      setAttendance(map);
    }
  };

  const fetchSummary = async () => {
    try {
      const { data } = await api.get(`/attendance/${id}/summary`);
      setSummary(data);
    } catch {}
  };

  const handleSave = async () => {
    if (!students.length) return toast.error('No students to mark');
    setSaving(true);
    try {
      const records = students.map(s => ({
        studentId: String(s._id),
        status: attendance[String(s._id)] || 'absent',
      }));
      await api.post(`/attendance/${id}`, { date: selectedDate, records });
      toast.success(`Attendance saved for ${new Date(selectedDate).toLocaleDateString()}`);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to save attendance');
    } finally { setSaving(false); }
  };

  const setAll = (status) => {
    const map = {};
    for (const s of students) map[String(s._id)] = status;
    setAttendance(map);
  };

  const filteredStudents = filter === 'all' ? students
    : filter === 'present' ? students.filter(s => attendance[String(s._id)] === 'present')
    : students.filter(s => attendance[String(s._id)] === 'absent');

  const presentCount = students.filter(s => attendance[String(s._id)] === 'present').length;
  const absentCount = students.length - presentCount;

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div>
              <div className="section-title">📅 Attendance</div>
              <div className="section-subtitle">
                {classroom?.subject?.name || 'Loading...'} • {classroom?.section && `Section ${classroom.section} • `}Year {classroom?.year}
              </div>
            </div>
            <Link to="/teacher" className="btn btn-secondary btn-sm">← Back</Link>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            {[['mark', '✏️ Mark Attendance'], ['summary', '📊 Summary']].map(([t, l]) => (
              <button key={t} onClick={() => setTab(t)} className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-secondary'}`}>{l}</button>
            ))}
          </div>

          {tab === 'mark' && (
            <>
              {/* Controls */}
              <div className="card" style={{ padding: 16, marginBottom: 20 }}>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ marginBottom: 4 }}>Date</label>
                    <input className="form-input" type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} style={{ width: 'auto' }} />
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', paddingBottom: 0 }}>
                    <button className="btn btn-success btn-sm" onClick={() => setAll('present')}>✅ All Present</button>
                    <button className="btn btn-danger btn-sm" onClick={() => setAll('absent')}>❌ All Absent</button>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {['all', 'present', 'absent'].map(f => (
                      <button key={f} onClick={() => setFilter(f)} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`} style={{ textTransform: 'capitalize' }}>{f}</button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stats bar */}
              {students.length > 0 && (
                <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Total', val: students.length, color: 'var(--cyan)' },
                    { label: 'Present', val: presentCount, color: 'var(--green)' },
                    { label: 'Absent', val: absentCount, color: 'var(--red)' },
                    { label: 'Rate', val: students.length > 0 ? `${((presentCount / students.length) * 100).toFixed(0)}%` : '0%', color: presentCount / students.length >= 0.75 ? 'var(--green)' : 'var(--yellow)' },
                  ].map(s => (
                    <div key={s.label} style={{ background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 18px', textAlign: 'center' }}>
                      <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.val}</div>
                      <div style={{ fontSize: 11, color: 'var(--text3)' }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {loading ? (
                <div className="empty-state"><p style={{ color: 'var(--text3)' }}>Loading...</p></div>
              ) : students.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">👥</div>
                  <h3>No students enrolled</h3>
                  <p style={{ color: 'var(--text3)', fontSize: 13 }}>Students will appear here once they register and get enrolled in this classroom.</p>
                </div>
              ) : (
                <div className="card">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {filteredStudents.map(s => {
                      const status = attendance[String(s._id)] || 'present';
                      return (
                        <div key={s._id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', borderRadius: 10, background: status === 'present' ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)', border: `1px solid ${status === 'present' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)'}`, transition: 'all 0.2s' }}>
                          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, color: '#fff', flexShrink: 0 }}>{s.name?.charAt(0)}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, fontSize: 14 }}>{s.name}</div>
                            <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                              {s.rollNumber && `Roll: ${s.rollNumber}`}
                              {s.section && ` • Sec ${s.section}`}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {['present', 'absent', 'late'].map(st => (
                              <button key={st} onClick={() => setAttendance(p => ({ ...p, [String(s._id)]: st }))}
                                style={{ padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 12, fontFamily: 'Inter,sans-serif', transition: 'all 0.2s', background: status === st ? (st === 'present' ? '#10b981' : st === 'absent' ? '#ef4444' : '#f59e0b') : 'var(--glass)', color: status === st ? '#fff' : 'var(--text3)' }}>
                                {st === 'present' ? '✓ P' : st === 'absent' ? '✗ A' : '~ L'}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
                    <button className="btn btn-primary" onClick={handleSave} disabled={saving} style={{ minWidth: 160 }}>
                      {saving ? '⏳ Saving...' : '💾 Save Attendance'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {tab === 'summary' && (
            <div className="card">
              {summary.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">📊</div><h3>No attendance records yet</h3></div>
              ) : (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr><th>Student</th><th>Roll No</th><th>Section</th><th>Present</th><th>Total</th><th>Attendance</th></tr>
                    </thead>
                    <tbody>
                      {summary.map((item, i) => {
                        const pct = Number(item.percentage);
                        const color = pct >= 75 ? 'var(--green)' : pct >= 60 ? 'var(--yellow)' : 'var(--red)';
                        return (
                          <tr key={i}>
                            <td><strong>{item.student?.name}</strong></td>
                            <td style={{ fontSize: 12, color: 'var(--text3)', fontFamily: 'monospace' }}>{item.student?.rollNumber || '—'}</td>
                            <td><span className="badge badge-purple">{item.student?.section || '—'}</span></td>
                            <td style={{ fontWeight: 600, color: 'var(--green)' }}>{item.present}</td>
                            <td>{item.total}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontWeight: 700, color, fontFamily: 'Space Grotesk' }}>{pct}%</span>
                                <div style={{ flex: 1, height: 6, background: 'var(--glass)', borderRadius: 3, minWidth: 60 }}>
                                  <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 3, transition: 'width 0.5s' }} />
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}