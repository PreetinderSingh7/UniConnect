import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

export default function ManageClassrooms() {
  const [classrooms, setClassrooms] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showStudents, setShowStudents] = useState(null);
  const [loading, setLoading] = useState(true);
  const [yearFilter, setYearFilter] = useState(0);
  const [form, setForm] = useState({ subjectId: '', teacherId: '', year: 1, section: 'General', session: '2024-2025', department: '' });

  useEffect(() => { fetchAll(); }, [yearFilter]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const q = yearFilter ? `?year=${yearFilter}` : '';
      const [cr, sub, tea] = await Promise.all([
        api.get(`/admin/classrooms${q}`),
        api.get('/admin/subjects'),
        api.get('/admin/teachers'),
      ]);
      setClassrooms(cr.data);
      setSubjects(sub.data);
      setTeachers(tea.data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/classrooms', form);
      toast.success('Classroom created & students auto-enrolled!');
      setShowModal(false); fetchAll();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const fetchStudentList = async (classroom) => {
    try {
      const { data } = await api.get(`/admin/students?year=${classroom.year}`);
      setAllStudents(data);
      setShowStudents(classroom);
    } catch {}
  };

  const addStudent = async (classroomId, studentId) => {
    try {
      await api.post(`/admin/classrooms/${classroomId}/add-student`, { studentId });
      toast.success('Student added!'); fetchAll();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const removeStudent = async (classroomId, studentId) => {
    try { await api.delete(`/admin/classrooms/${classroomId}/remove-student/${studentId}`); toast.success('Removed'); fetchAll(); } catch {}
  };

  const subjectsByYear = subjects.filter(s => !form.year || s.year === Number(form.year));

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">🏛️ Classrooms</div><div className="section-subtitle">{classrooms.length} classrooms</div></div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Classroom</button>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            {[0, 1, 2, 3, 4].map(y => (
              <button key={y} onClick={() => setYearFilter(y)} className={`btn btn-sm ${yearFilter === y ? 'btn-primary' : 'btn-secondary'}`}>
                {y === 0 ? 'All' : `Year ${y}`}
              </button>
            ))}
          </div>

          {loading ? <div className="empty-state"><p style={{ color: 'var(--text3)' }}>Loading...</p></div>
            : classrooms.length === 0 ? <div className="empty-state"><div className="empty-state-icon">🏛️</div><h3>No classrooms yet</h3></div>
            : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {classrooms.map(c => (
                  <div key={c._id} className="card" style={{ padding: 18 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                          <div style={{ fontSize: 16, fontWeight: 800 }}>{c.subject?.name}</div>
                          <span className="badge badge-purple">Year {c.year}</span>
                          {c.section && c.section !== 'General' && <span className="badge badge-cyan">Sec {c.section}</span>}
                          {c.session && <span className="badge" style={{ background: 'var(--glass)' }}>{c.session}</span>}
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 8 }}>
                          Teacher: <strong style={{ color: c.teacher ? 'var(--text)' : 'var(--red)' }}>{c.teacher?.name || 'Not assigned'}</strong>
                          {c.department && ` • ${c.department}`}
                        </div>
                        <div style={{ fontSize: 13 }}>
                          <span style={{ color: 'var(--green)', fontWeight: 700 }}>{c.students?.length || 0}</span>
                          <span style={{ color: 'var(--text3)' }}> students enrolled</span>
                        </div>
                      </div>
                      <button className="btn btn-secondary btn-sm" onClick={() => fetchStudentList(c)}>👥 Manage Students</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>

      {/* Create Classroom Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header"><h3 className="modal-title">+ Create Classroom</h3><button className="modal-close" onClick={() => setShowModal(false)}>✕</button></div>
            <p style={{ fontSize: 13, color: 'var(--cyan)', marginBottom: 16 }}>Students of matching year + section will be auto-enrolled.</p>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <select className="form-select" value={form.year} onChange={e => setForm(p => ({ ...p, year: Number(e.target.value), subjectId: '' }))}>
                    {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Section</label>
                  <select className="form-select" value={form.section} onChange={e => setForm(p => ({ ...p, section: e.target.value }))}>
                    <option value="General">General (all sections)</option>
                    {['A', 'B', 'C', 'D', 'E'].map(s => <option key={s} value={s}>Section {s}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Subject <span style={{ color: 'var(--red)' }}>*</span></label>
                  <select className="form-select" value={form.subjectId} onChange={e => setForm(p => ({ ...p, subjectId: e.target.value }))} required>
                    <option value="">Select subject...</option>
                    {subjectsByYear.map(s => <option key={s._id} value={s._id}>{s.name} ({s.code})</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Teacher (optional)</label>
                  <select className="form-select" value={form.teacherId} onChange={e => setForm(p => ({ ...p, teacherId: e.target.value }))}>
                    <option value="">Assign later</option>
                    {teachers.map(t => <option key={t._id} value={t._id}>{t.name} — {t.department || 'No dept'}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Session</label><input className="form-input" value={form.session} onChange={e => setForm(p => ({ ...p, session: e.target.value }))} placeholder="2024-2025" /></div>
                <div className="form-group"><label className="form-label">Department (optional)</label><input className="form-input" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} placeholder="CS, IT..." /></div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>✅ Create Classroom</button>
            </form>
          </div>
        </div>
      )}

      {/* Manage Students Modal */}
      {showStudents && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowStudents(null)}>
          <div className="modal" style={{ maxWidth: 640 }}>
            <div className="modal-header">
              <h3 className="modal-title">👥 {showStudents.subject?.name} — Students</h3>
              <button className="modal-close" onClick={() => setShowStudents(null)}>✕</button>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 16 }}>
              Enrolled: <strong>{showStudents.students?.length || 0}</strong> students • Year {showStudents.year} {showStudents.section !== 'General' && `Sec ${showStudents.section}`}
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, color: 'var(--cyan)' }}>Enrolled Students</div>
              {(showStudents.students || []).length === 0 ? <p style={{ color: 'var(--text3)', fontSize: 13 }}>No students enrolled</p> : (
                <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                  {(showStudents.students || []).map(s => (
                    <div key={s._id || s} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 13 }}>{s.name || 'Student'} {s.rollNumber && `(${s.rollNumber})`} {s.section && `Sec ${s.section}`}</span>
                      <button className="btn btn-danger btn-sm" onClick={() => removeStudent(showStudents._id, s._id || s)}>Remove</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, color: 'var(--purple2)' }}>Add Students (Year {showStudents.year})</div>
              <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                {allStudents.filter(s => !(showStudents.students || []).some(e => String(e._id || e) === String(s._id))).map(s => (
                  <div key={s._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 13 }}>{s.name} {s.rollNumber && `(${s.rollNumber})`} Sec {s.section}</span>
                    <button className="btn btn-success btn-sm" onClick={() => addStudent(showStudents._id, s._id)}>+ Add</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}