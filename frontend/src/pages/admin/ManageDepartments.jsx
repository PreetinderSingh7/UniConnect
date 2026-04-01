import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

const EMPTY = { name: '', code: '', description: '', headOfDepartment: '', totalSeats: 60 };

export default function ManageDepartments() {
  const [depts, setDepts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { fetchDepts(); }, []);
  const fetchDepts = async () => { try { const { data } = await api.get('/admin/departments'); setDepts(data); } catch {} };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) { await api.put(`/admin/departments/${editId}`, form); toast.success('Updated!'); }
      else { await api.post('/admin/departments', form); toast.success('Department added!'); }
      setShowModal(false); setForm(EMPTY); setEditId(null); fetchDepts();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleEdit = (d) => { setForm({ name: d.name, code: d.code, description: d.description || '', headOfDepartment: d.headOfDepartment || '', totalSeats: d.totalSeats || 60 }); setEditId(d._id); setShowModal(true); };
  const handleDelete = async (id) => {
    if (!confirm('Delete this department?')) return;
    try { await api.delete(`/admin/departments/${id}`); toast.success('Deleted'); fetchDepts(); } catch {}
  };

  const DEPT_COLORS = ['#3b82f6','#06b6d4','#6366f1','#10b981','#f59e0b','#ec4899','#8b5cf6','#f97316'];

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div>
              <div className="section-title">🏛️ Departments</div>
              <div className="section-subtitle">{depts.length} departments</div>
            </div>
            <button className="btn btn-primary" onClick={() => { setForm(EMPTY); setEditId(null); setShowModal(true); }}>+ Add Department</button>
          </div>

          {depts.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">🏛️</div><h3>No departments yet</h3><p style={{ color: 'var(--text3)', fontSize: 13 }}>Add departments so students can select them during registration</p></div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16 }}>
              {depts.map((d, i) => {
                const color = DEPT_COLORS[i % DEPT_COLORS.length];
                return (
                  <div key={d._id} className="card" style={{ borderTop: `3px solid ${color}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div style={{ width: 44, height: 44, borderRadius: 12, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🏛️</div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(d)}>✏️</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(d._id)}>🗑️</button>
                      </div>
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>{d.name}</div>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                      <span className="badge badge-blue">{d.code}</span>
                      <span className="badge badge-cyan">{d.totalSeats} seats</span>
                    </div>
                    {d.description && <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 8, lineHeight: 1.5 }}>{d.description}</p>}
                    {d.headOfDepartment && <div style={{ fontSize: 12, color: 'var(--text3)' }}>👤 HOD: <strong style={{ color: 'var(--text2)' }}>{d.headOfDepartment}</strong></div>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">{editId ? '✏️ Edit Department' : '+ Add Department'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Department Name *</label><input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Computer Science" required /></div>
                <div className="form-group"><label className="form-label">Short Code *</label><input className="form-input" value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="CS" required /></div>
              </div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Brief description of the department..." /></div>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Head of Department</label><input className="form-input" value={form.headOfDepartment} onChange={e => setForm(p => ({ ...p, headOfDepartment: e.target.value }))} placeholder="Prof. Name" /></div>
                <div className="form-group"><label className="form-label">Total Seats</label><input className="form-input" type="number" value={form.totalSeats} onChange={e => setForm(p => ({ ...p, totalSeats: Number(e.target.value) }))} min="1" /></div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>{editId ? '💾 Update' : '➕ Add Department'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}