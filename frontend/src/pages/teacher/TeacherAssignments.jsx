import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

const EMPTY = { title: '', description: '', classroomId: '', dueDate: '', maxMarks: 100 };

export default function TeacherAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { fetchAll(); }, []);
  const fetchAll = async () => {
    try {
      const [a, c] = await Promise.all([api.get('/teacher/assignments'), api.get('/teacher/classrooms')]);
      setAssignments(a.data); setClassrooms(c.data);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/teacher/assignments', { ...form, classroom: form.classroomId });
      toast.success('Assignment created!');
      setShowModal(false); setForm(EMPTY); fetchAll();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this assignment?')) return;
    try { await api.delete(`/teacher/assignments/${id}`); toast.success('Deleted'); fetchAll(); } catch {}
  };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">📝 Assignments</div><div className="section-subtitle">{assignments.length} total</div></div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Assignment</button>
          </div>
          {assignments.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📝</div><h3>No assignments yet</h3></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {assignments.map(a => (
                <div key={a._id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{a.title}</div>
                      <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 10 }}>{a.description}</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <span className="badge badge-cyan">{a.classroom?.name}</span>
                        <span className="badge badge-yellow">Max: {a.maxMarks} marks</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ color: new Date(a.dueDate) < new Date() ? 'var(--red)' : 'var(--green)', fontWeight: 700, marginBottom: 8 }}>
                        Due: {new Date(a.dueDate).toLocaleDateString()}
                      </div>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a._id)}>🗑️ Delete</button>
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
          <div className="modal">
            <div className="modal-header"><h3 className="modal-title">+ Create Assignment</h3><button className="modal-close" onClick={() => setShowModal(false)}>✕</button></div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Classroom</label>
                <select className="form-select" value={form.classroomId} onChange={e => setForm(p => ({ ...p, classroomId: e.target.value }))} required>
                  <option value="">Select Classroom</option>
                  {classrooms.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} required /></div>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={form.dueDate} onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Max Marks</label><input className="form-input" type="number" value={form.maxMarks} onChange={e => setForm(p => ({ ...p, maxMarks: Number(e.target.value) }))} min="1" /></div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>➕ Create Assignment</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}