import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

const EMPTY = { title: '', company: '', description: '', type: 'on-campus', eligibleYears: [3, 4], minAttendance: 75, minMarks: 60, package: '', location: '', deadline: '', applyLink: '', requirements: '', status: 'active' };

export default function ManagePlacements() {
  const [placements, setPlacements] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { fetchPlacements(); }, []);
  const fetchPlacements = async () => { try { const { data } = await api.get('/admin/placements'); setPlacements(data); } catch {} };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...form, requirements: form.requirements ? form.requirements.split(',').map(s => s.trim()).filter(Boolean) : [], eligibleYears: form.eligibleYears };
    try {
      if (editId) { await api.put(`/admin/placements/${editId}`, payload); toast.success('Updated!'); }
      else { await api.post('/admin/placements', payload); toast.success('Placement added!'); }
      setShowModal(false); setForm(EMPTY); setEditId(null); fetchPlacements();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleEdit = (p) => {
    setForm({ ...p, requirements: (p.requirements || []).join(', '), deadline: p.deadline ? p.deadline.split('T')[0] : '' });
    setEditId(p._id); setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this placement?')) return;
    try { await api.delete(`/admin/placements/${id}`); toast.success('Deleted'); fetchPlacements(); } catch {}
  };

  const toggleYear = (y) => setForm(p => ({ ...p, eligibleYears: p.eligibleYears.includes(y) ? p.eligibleYears.filter(x => x !== y) : [...p.eligibleYears, y] }));

  const TYPE_COLORS = { 'on-campus': 'badge-green', 'off-campus': 'badge-cyan', 'internship': 'badge-purple', 'ppo': 'badge-yellow' };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">💼 Placements</div><div className="section-subtitle">{placements.length} opportunities posted</div></div>
            <button className="btn btn-primary" onClick={() => { setForm(EMPTY); setEditId(null); setShowModal(true); }}>+ Add Placement</button>
          </div>

          {placements.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">💼</div><h3>No placements yet</h3><p style={{ color: 'var(--text3)', fontSize: 13 }}>Add placement opportunities for Year 3 & 4 students</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {placements.map(p => (
                <div key={p._id} className="card" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
                        <div style={{ fontSize: 17, fontWeight: 800 }}>{p.title}</div>
                        <span className={`badge ${TYPE_COLORS[p.type]}`}>{p.type}</span>
                        <span className={`badge ${p.status === 'active' ? 'badge-green' : p.status === 'upcoming' ? 'badge-yellow' : 'badge-red'}`}>{p.status}</span>
                      </div>
                      <div style={{ fontSize: 14, color: 'var(--cyan)', fontWeight: 600, marginBottom: 6 }}>{p.company}</div>
                      <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 8 }}>{p.description.slice(0, 120)}...</div>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12, color: 'var(--text3)' }}>💰 {p.package || 'TBD'}</span>
                        <span style={{ fontSize: 12, color: 'var(--text3)' }}>📅 {p.deadline ? new Date(p.deadline).toLocaleDateString() : 'Open'}</span>
                        <span style={{ fontSize: 12, color: 'var(--text3)' }}>🎓 Year {p.eligibleYears?.join(', ')}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(p)}>✏️ Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p._id)}>🗑️</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 620 }}>
            <div className="modal-header">
              <h3 className="modal-title">{editId ? '✏️ Edit Placement' : '+ Add Placement'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Job Title</label><input className="form-input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Company Name</label><input className="form-input" value={form.company} onChange={e => setForm(p => ({ ...p, company: e.target.value }))} required /></div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} required /></div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-select" value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
                    <option value="on-campus">On Campus</option>
                    <option value="off-campus">Off Campus</option>
                    <option value="internship">Internship</option>
                    <option value="ppo">PPO</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}>
                    <option value="upcoming">Upcoming</option>
                    <option value="active">Active</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Package (e.g. 12 LPA)</label><input className="form-input" value={form.package} onChange={e => setForm(p => ({ ...p, package: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Location</label><input className="form-input" value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Deadline</label><input className="form-input" type="date" value={form.deadline} onChange={e => setForm(p => ({ ...p, deadline: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Apply Link</label><input className="form-input" value={form.applyLink} onChange={e => setForm(p => ({ ...p, applyLink: e.target.value }))} placeholder="https://..." /></div>
                <div className="form-group"><label className="form-label">Min. Attendance %</label><input className="form-input" type="number" value={form.minAttendance} onChange={e => setForm(p => ({ ...p, minAttendance: Number(e.target.value) }))} min="0" max="100" /></div>
                <div className="form-group"><label className="form-label">Min. Marks %</label><input className="form-input" type="number" value={form.minMarks} onChange={e => setForm(p => ({ ...p, minMarks: Number(e.target.value) }))} min="0" max="100" /></div>
              </div>
              <div className="form-group">
                <label className="form-label">Eligible Years</label>
                <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                  {[1,2,3,4].map(y => (
                    <button key={y} type="button" onClick={() => toggleYear(y)}
                      style={{ padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, fontFamily: 'Inter,sans-serif', background: form.eligibleYears.includes(y) ? 'var(--grad)' : 'var(--glass)', color: form.eligibleYears.includes(y) ? '#fff' : 'var(--text3)', transition: 'all 0.2s' }}>
                      Year {y}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group"><label className="form-label">Requirements (comma-separated)</label><input className="form-input" value={form.requirements} onChange={e => setForm(p => ({ ...p, requirements: e.target.value }))} placeholder="React, Node.js, DSA..." /></div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>{editId ? '💾 Update' : '🚀 Post Placement'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}