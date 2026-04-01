import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

export default function ManageSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', year: 1, department: '', credits: 4 });

  useEffect(() => { fetchSubjects(); }, []);
  const fetchSubjects = async () => { try { const { data } = await api.get('/admin/subjects'); setSubjects(data); } catch {} };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/subjects', form); toast.success('Subject created!'); setShowModal(false); setForm({ name: '', code: '', year: 1, department: '', credits: 4 }); fetchSubjects(); }
    catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this subject?')) return;
    try { await api.delete(`/admin/subjects/${id}`); toast.success('Deleted'); fetchSubjects(); } catch {}
  };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">📚 Subjects</div><div className="section-subtitle">{subjects.length} subjects created</div></div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Subject</button>
          </div>
          <div className="grid-3">
            {subjects.length === 0 ? (
              <div className="empty-state" style={{ gridColumn: '1/-1' }}><div className="empty-state-icon">📚</div><h3>No subjects yet</h3></div>
            ) : subjects.map(s => (
              <div key={s._id} className="card" style={{ position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <span className="badge badge-purple">Year {s.year}</span>
                  <button onClick={() => handleDelete(s._id)} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 16 }}>✕</button>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>{s.name}</div>
                <div style={{ fontFamily: 'monospace', color: 'var(--cyan)', fontSize: 13, marginBottom: 8 }}>{s.code}</div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <span style={{ fontSize: 12, color: 'var(--text3)' }}>📂 {s.department || 'All Depts.'}</span>
                  <span style={{ fontSize: 12, color: 'var(--text3)' }}>⭐ {s.credits} Credits</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header"><h3 className="modal-title">+ Add Subject</h3><button className="modal-close" onClick={() => setShowModal(false)}>✕</button></div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Subject Name</label><input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Subject Code</label><input className="form-input" value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Year</label><select className="form-select" value={form.year} onChange={e => setForm(p => ({ ...p, year: Number(e.target.value) }))}>{[1,2,3,4].map(y => <option key={y} value={y}>Year {y}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Credits</label><input className="form-input" type="number" min="1" max="6" value={form.credits} onChange={e => setForm(p => ({ ...p, credits: Number(e.target.value) }))} /></div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label">Department (leave blank for all)</label><input className="form-input" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} placeholder="CS, IT, ME..." /></div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>➕ Create Subject</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}