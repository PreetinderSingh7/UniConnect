import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

const EMPTY = { name: '', email: '', password: '', department: '', phone: '' };
const SECTIONS = ['A', 'B', 'C', 'D', 'E'];

export default function ManageTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showEdit, setShowEdit] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [yearFilter, setYearFilter] = useState(0);
  const [search, setSearch] = useState('');
  // Assignment editing
  const [editAssignments, setEditAssignments] = useState([]);

  useEffect(() => { fetchTeachers(); }, [yearFilter, search]);

  const fetchTeachers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (yearFilter) params.set('year', yearFilter);
      if (search) params.set('search', search);
      const { data } = await api.get(`/admin/teachers?${params}`);
      setTeachers(data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/teachers', form); toast.success('Teacher added!'); setShowModal(false); setForm(EMPTY); fetchTeachers(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this teacher?')) return;
    try { await api.delete(`/admin/teachers/${id}`); toast.success('Deactivated'); fetchTeachers(); } catch {}
  };

  const handleSaveAssignments = async (teacherId) => {
    try {
      const { data } = await api.put(`/admin/teachers/${teacherId}/assignments`, { teacherAssignments: editAssignments });
      toast.success(data.message); setShowEdit(null); fetchTeachers();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const openEditAssignments = (t) => {
    setEditAssignments(t.teacherAssignments?.length ? [...t.teacherAssignments] : []);
    setShowEdit(t);
  };

  const toggleEditYear = (y) => {
    if (editAssignments.find(a => a.year === y)) {
      setEditAssignments(prev => prev.filter(a => a.year !== y));
    } else {
      setEditAssignments(prev => [...prev, { year: y, sections: ['A'], subjectIds: [] }]);
    }
  };

  const toggleEditSection = (year, sec) => {
    setEditAssignments(prev => prev.map(a => a.year !== year ? a : {
      ...a,
      sections: a.sections.includes(sec) ? a.sections.filter(s => s !== sec) : [...a.sections, sec],
    }));
  };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">👨‍🏫 Manage Teachers</div><div className="section-subtitle">{teachers.length} shown</div></div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Teacher</button>
          </div>

          <div className="card" style={{ marginBottom: 20, padding: 16 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <input className="form-input" style={{ flex: 1, minWidth: 200 }} placeholder="🔍 Search teachers..." value={search} onChange={e => setSearch(e.target.value)} />
              <select className="form-select" style={{ width: 'auto' }} value={yearFilter} onChange={e => setYearFilter(Number(e.target.value))}>
                <option value={0}>All Years</option>
                {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            {[0, 1, 2, 3, 4].map(y => (
              <button key={y} onClick={() => setYearFilter(y)} className={`btn btn-sm ${yearFilter === y ? 'btn-primary' : 'btn-secondary'}`}>
                {y === 0 ? 'All' : `Year ${y}`}
              </button>
            ))}
          </div>

          {loading ? <div className="empty-state"><p style={{ color: 'var(--text3)' }}>Loading...</p></div>
            : teachers.length === 0 ? <div className="empty-state"><div className="empty-state-icon">👨‍🏫</div><h3>No teachers found</h3></div>
            : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {teachers.map(t => (
                  <div key={t._id} className="card" style={{ padding: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                      <div style={{ width: 48, height: 48, borderRadius: 14, background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 20, color: '#fff', flexShrink: 0, overflow: 'hidden' }}>
                        {t.avatar ? <img src={t.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : t.name.charAt(0)}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 16 }}>{t.name}</strong>
                          <span className={`badge ${t.isApproved ? 'badge-green' : 'badge-yellow'}`}>{t.isApproved ? 'Approved' : 'Pending'}</span>
                          <span className={`badge ${t.isActive ? 'badge-cyan' : 'badge-red'}`}>{t.isActive ? 'Active' : 'Inactive'}</span>
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 10 }}>{t.email} {t.department && `• ${t.department}`}</div>

                        {/* Assignments summary */}
                        {t.teacherAssignments?.length > 0 && (
                          <div style={{ marginBottom: 8 }}>
                            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>YEAR ASSIGNMENTS</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {t.teacherAssignments.map((a, i) => (
                                <span key={i} style={{ padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)', color: 'var(--purple2)' }}>
                                  Y{a.year} — Sec {a.sections?.join(', ') || 'All'}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Classrooms */}
                        {t.classrooms?.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {t.classrooms.map(c => (
                              <span key={c._id} style={{ padding: '3px 8px', borderRadius: 6, fontSize: 10, fontWeight: 600, background: 'var(--glass)', border: '1px solid var(--border)', color: 'var(--cyan)' }}>
                                Y{c.year}{c.section && `-${c.section}`} • {c.subject?.name} ({c.students?.length || 0})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEditAssignments(t)}>✏️ Assignments</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t._id)}>🗑️</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
      </div>

      {/* Add Teacher Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header"><h3 className="modal-title">+ Add Teacher</h3><button className="modal-close" onClick={() => setShowModal(false)}>✕</button></div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Password</label><input className="form-input" type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} /></div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} /></div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>✅ Add Teacher</button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Assignments Modal */}
      {showEdit && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowEdit(null)}>
          <div className="modal" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h3 className="modal-title">✏️ Edit Year Assignments — {showEdit.name}</h3>
              <button className="modal-close" onClick={() => setShowEdit(null)}>✕</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 16 }}>Select years and sections. Saving will auto-sync classrooms.</p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {[1, 2, 3, 4].map(y => (
                <button key={y} type="button" onClick={() => toggleEditYear(y)}
                  style={{ flex: 1, padding: '10px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, background: editAssignments.find(a => a.year === y) ? 'linear-gradient(135deg,#7c3aed,#06b6d4)' : 'var(--glass)', color: editAssignments.find(a => a.year === y) ? '#fff' : 'var(--text3)', fontFamily: 'Inter,sans-serif', transition: 'all 0.2s' }}>
                  Y{y}
                </button>
              ))}
            </div>
            {editAssignments.sort((a, b) => a.year - b.year).map(assignment => (
              <div key={assignment.year} style={{ background: 'var(--glass)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: 12, padding: 14, marginBottom: 12 }}>
                <div style={{ fontWeight: 700, color: 'var(--purple2)', marginBottom: 10 }}>Year {assignment.year}</div>
                <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 6 }}>Sections</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {SECTIONS.map(s => (
                    <button key={s} type="button" onClick={() => toggleEditSection(assignment.year, s)}
                      style={{ width: 36, height: 36, borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: 13, background: (assignment.sections || []).includes(s) ? '#7c3aed' : 'rgba(255,255,255,0.06)', color: (assignment.sections || []).includes(s) ? '#fff' : 'var(--text3)', fontFamily: 'Inter,sans-serif', transition: 'all 0.2s' }}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} onClick={() => handleSaveAssignments(showEdit._id)}>
              💾 Save & Sync Classrooms
            </button>
          </div>
        </div>
      )}
    </div>
  );
}