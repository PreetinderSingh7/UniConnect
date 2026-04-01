import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

const YEARS = [0, 1, 2, 3, 4]; // 0 = All
const FILTERS = [
  { value: '', label: '👥 All Students' },
  { value: 'low-attendance', label: '⚠️ Low Attendance (<75%)' },
  { value: 'low-marks', label: '📉 Low Marks (<50%)' },
];
const EMPTY = { name: '', email: '', password: '', rollNumber: '', year: 1, department: '', phone: '', parentEmail: '' };

export default function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState(0);
  const [filter, setFilter] = useState('');
  const [promoting, setPromoting] = useState(null);

  useEffect(() => { fetchStudents(); }, [search, yearFilter, filter]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (yearFilter) params.set('year', yearFilter);
      if (filter) params.set('filter', filter);
      const { data } = await api.get(`/admin/students?${params}`);
      setStudents(data);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  const fetchDetail = async (id) => {
    try { const { data } = await api.get(`/admin/students/${id}/detail`); setShowDetail(data); }
    catch { toast.error('Failed to load details'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) { await api.put(`/admin/students/${editId}`, form); toast.success('Updated!'); }
      else { await api.post('/admin/students', form); toast.success('Student added!'); }
      setShowModal(false); setForm(EMPTY); setEditId(null); fetchStudents();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleEdit = (s) => {
    setForm({ name: s.name, email: s.email, password: '', rollNumber: s.rollNumber||'', year: s.year||1, department: s.department||'', phone: s.phone||'', parentEmail: s.parentEmail||'' });
    setEditId(s._id); setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Deactivate?')) return;
    try { await api.delete(`/admin/students/${id}`); toast.success('Deactivated'); fetchStudents(); } catch {}
  };

  const handlePromote = async (id) => {
    if (!confirm('Promote this student to next year?')) return;
    setPromoting(id);
    try { const { data } = await api.post(`/admin/students/${id}/promote`); toast.success(data.message); fetchStudents(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setPromoting(null); }
  };

  const attColor = (pct) => pct === 'N/A' ? 'var(--text3)' : Number(pct) >= 75 ? 'var(--green)' : Number(pct) >= 60 ? 'var(--yellow)' : 'var(--red)';

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div>
              <div className="section-title">👥 Manage Students</div>
              <div className="section-subtitle">{students.length} students shown</div>
            </div>
            <button className="btn btn-primary" onClick={() => { setForm(EMPTY); setEditId(null); setShowModal(true); }}>+ Add Student</button>
          </div>

          {/* Filters Bar */}
          <div className="card" style={{ marginBottom: 20, padding: 16 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <input className="form-input" style={{ flex: 1, minWidth: 200 }} placeholder="🔍 Search name, email, roll no..." value={search} onChange={e => setSearch(e.target.value)} />
              <select className="form-select" style={{ width: 'auto' }} value={yearFilter} onChange={e => setYearFilter(Number(e.target.value))}>
                <option value={0}>All Years</option>
                {[1,2,3,4].map(y => <option key={y} value={y}>Year {y}</option>)}
              </select>
              <select className="form-select" style={{ width: 'auto' }} value={filter} onChange={e => setFilter(e.target.value)}>
                {FILTERS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
          </div>

          {/* Year tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            {YEARS.map(y => (
              <button key={y} onClick={() => setYearFilter(y)}
                className={`btn btn-sm ${yearFilter === y ? 'btn-primary' : 'btn-secondary'}`}>
                {y === 0 ? 'All' : `Year ${y}`}
              </button>
            ))}
          </div>

          <div className="card">
            {loading ? (
              <div className="empty-state"><p style={{ color: 'var(--text3)' }}>Loading...</p></div>
            ) : students.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">{filter === 'low-attendance' ? '⚠️' : filter === 'low-marks' ? '📉' : '👥'}</div>
                <h3>{filter ? 'No students match this filter' : 'No students found'}</h3>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name / Roll</th>
                      <th>Email</th>
                      <th>Year</th>
                      <th>Dept</th>
                      <th>Attendance</th>
                      {filter === 'low-marks' && <th>Avg Marks</th>}
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map(s => (
                      <tr key={s._id}>
                        <td>
                          <strong style={{ color: 'var(--text)', display: 'block' }}>{s.name}</strong>
                          <small style={{ color: 'var(--cyan)', fontFamily: 'monospace' }}>{s.rollNumber || '—'}</small>
                        </td>
                        <td style={{ fontSize: 13 }}>{s.email}</td>
                        <td><span className="badge badge-purple">Year {s.year || '—'}</span></td>
                        <td style={{ fontSize: 13 }}>{s.department || '—'}</td>
                        <td>
                          <span style={{ fontWeight: 700, color: attColor(s.attPct), fontFamily: 'Space Grotesk' }}>
                            {s.attPct !== undefined ? `${s.attPct}%` : '—'}
                          </span>
                        </td>
                        {filter === 'low-marks' && <td><span style={{ fontWeight: 700, color: 'var(--red)' }}>{s.avgMarks}%</span></td>}
                        <td><span className={`badge ${s.isActive ? 'badge-green' : 'badge-red'}`}>{s.isActive ? 'Active' : 'Off'}</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => fetchDetail(s._id)}>👁️</button>
                            <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(s)}>✏️</button>
                            {s.year < 4 && (
                              <button className="btn btn-success btn-sm" onClick={() => handlePromote(s._id)} disabled={promoting === s._id}>
                                {promoting === s._id ? '⏳' : '⬆️'}
                              </button>
                            )}
                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s._id)}>🗑️</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">{editId ? '✏️ Edit Student' : '+ Add Student'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={form.name} onChange={e => setForm(p=>({...p,name:e.target.value}))} required /></div>
                <div className="form-group"><label className="form-label">Roll Number</label><input className="form-input" value={form.rollNumber} onChange={e => setForm(p=>({...p,rollNumber:e.target.value}))} /></div>
                <div className="form-group"><label className="form-label">Email</label><input className="form-input" type="email" value={form.email} onChange={e => setForm(p=>({...p,email:e.target.value}))} required /></div>
                <div className="form-group"><label className="form-label">Password {editId && '(blank = keep)'}</label><input className="form-input" type="password" value={form.password} onChange={e => setForm(p=>({...p,password:e.target.value}))} required={!editId} /></div>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <select className="form-select" value={form.year} onChange={e => setForm(p=>({...p,year:Number(e.target.value)}))}>
                    {[1,2,3,4].map(y=><option key={y} value={y}>Year {y}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={form.department} onChange={e => setForm(p=>({...p,department:e.target.value}))} placeholder="CS, IT, ME..." /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(p=>({...p,phone:e.target.value}))} /></div>
                <div className="form-group"><label className="form-label">Parent Email</label><input className="form-input" type="email" value={form.parentEmail} onChange={e => setForm(p=>({...p,parentEmail:e.target.value}))} /></div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>{editId ? '💾 Update' : '➕ Add Student'}</button>
            </form>
          </div>
        </div>
      )}

      {/* Student Detail Modal */}
      {showDetail && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowDetail(null)}>
          <div className="modal" style={{ maxWidth: 680 }}>
            <div className="modal-header">
              <h3 className="modal-title">👤 {showDetail.student?.name}</h3>
              <button className="modal-close" onClick={() => setShowDetail(null)}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
              {[
                ['📧 Email', showDetail.student?.email],
                ['🆔 Roll No.', showDetail.student?.rollNumber || '—'],
                ['📅 Year', `Year ${showDetail.student?.year}`],
                ['🏢 Dept.', showDetail.student?.department || '—'],
                ['📱 Phone', showDetail.student?.phone || '—'],
                ['👨‍👩‍👦 Parent Email', showDetail.student?.parentEmail || '—'],
              ].map(([l, v]) => (
                <div key={l} style={{ background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 10, padding: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>{l}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{v}</div>
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 700, marginBottom: 12, color: 'var(--cyan)' }}>📅 Attendance by Subject</div>
              {showDetail.attendanceBySubject?.length === 0 ? <p style={{ color: 'var(--text3)', fontSize: 13 }}>No attendance recorded yet</p> : (
                showDetail.attendanceBySubject?.map((a, i) => {
                  const pct = Number(a.pct);
                  return (
                    <div key={i} style={{ marginBottom: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                        <span style={{ color: 'var(--text2)' }}>{a.classroom}</span>
                        <span style={{ fontWeight: 700, color: pct >= 75 ? 'var(--green)' : pct >= 60 ? 'var(--yellow)' : 'var(--red)' }}>{pct}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className={`progress-fill ${pct >= 75 ? 'green' : pct >= 60 ? 'yellow' : 'red'}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div>
              <div style={{ fontWeight: 700, marginBottom: 12, color: 'var(--purple2)' }}>📊 Marks</div>
              {showDetail.marks?.length === 0 ? <p style={{ color: 'var(--text3)', fontSize: 13 }}>No marks recorded yet</p> : (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead><tr><th>Subject</th><th>ST1</th><th>ST2</th><th>ST3</th><th>End</th></tr></thead>
                    <tbody>
                      {showDetail.marks?.map(m => (
                        <tr key={m._id}>
                          <td>{m.classroom?.subject?.name || '—'}</td>
                          {[m.st1, m.st2, m.st3, m.endTerm].map((v, i) => (
                            <td key={i}><span style={{ fontWeight: 700, color: v >= 75 ? 'var(--green)' : v >= 50 ? 'var(--yellow)' : 'var(--red)' }}>{v}</span></td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}