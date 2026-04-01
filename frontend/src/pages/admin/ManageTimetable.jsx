import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const EMPTY_SLOT = { day: 'Monday', startTime: '09:00', endTime: '10:00', subject: '', teacherName: '', room: '' };

export default function ManageTimetable() {
  const [timetables, setTimetables] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [year, setYear] = useState(1);
  const [department, setDepartment] = useState('');
  const [session, setSession] = useState('2024-2025');
  const [slots, setSlots] = useState([{ ...EMPTY_SLOT }]);
  const [editId, setEditId] = useState(null);
  const [yearFilter, setYearFilter] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { fetchTimetables(); }, [yearFilter]);
  const fetchTimetables = async () => {
    try {
      const q = yearFilter ? `?year=${yearFilter}` : '';
      const { data } = await api.get(`/admin/timetables${q}`);
      setTimetables(data);
    } catch {}
  };

  const handleEdit = (t) => {
    setYear(t.year); setDepartment(t.department || ''); setSession(t.session);
    setSlots(t.slots?.length ? t.slots : [{ ...EMPTY_SLOT }]);
    setEditId(t._id); setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/timetables', { year: Number(year), department, session, slots });
      toast.success(editId ? 'Timetable updated!' : 'Timetable created!');
      setShowModal(false); setSlots([{ ...EMPTY_SLOT }]); setEditId(null); fetchTimetables();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this timetable?')) return;
    try { await api.delete(`/admin/timetables/${id}`); toast.success('Deleted'); fetchTimetables(); } catch {}
  };

  const addSlot = () => setSlots(p => [...p, { ...EMPTY_SLOT }]);
  const removeSlot = (i) => setSlots(p => p.filter((_, idx) => idx !== i));
  const updateSlot = (i, key, val) => setSlots(p => p.map((s, idx) => idx === i ? { ...s, [key]: val } : s));

  const DAY_COLORS = { Monday:'#7c3aed', Tuesday:'#06b6d4', Wednesday:'#ec4899', Thursday:'#10b981', Friday:'#f59e0b', Saturday:'#6366f1' };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">📅 Timetables</div><div className="section-subtitle">{timetables.length} timetables created</div></div>
            <button className="btn btn-primary" onClick={() => { setSlots([{ ...EMPTY_SLOT }]); setEditId(null); setShowModal(true); }}>+ Create Timetable</button>
          </div>

          {/* Year filter */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            {[0,1,2,3,4].map(y => (
              <button key={y} onClick={() => setYearFilter(y)} className={`btn btn-sm ${yearFilter === y ? 'btn-primary' : 'btn-secondary'}`}>{y === 0 ? 'All' : `Year ${y}`}</button>
            ))}
          </div>

          {timetables.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📅</div><h3>No timetables yet</h3></div>
          ) : timetables.map(t => (
            <div key={t._id} className="card" style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Year {t.year} {t.department && `— ${t.department}`}</div>
                  <div style={{ display: 'flex', gap: 8 }}><span className="badge badge-cyan">{t.session}</span><span className="badge badge-purple">{t.slots?.length || 0} periods</span></div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(t)}>✏️ Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t._id)}>🗑️</button>
                </div>
              </div>
              {/* Preview by day */}
              {DAYS.map(day => {
                const daySlots = (t.slots || []).filter(s => s.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
                if (!daySlots.length) return null;
                return (
                  <div key={day} style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: DAY_COLORS[day], marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 }}>{day}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {daySlots.map((s, i) => (
                        <div key={i} style={{ padding: '8px 14px', background: 'var(--glass)', border: `1px solid ${DAY_COLORS[day]}30`, borderRadius: 10, borderLeft: `3px solid ${DAY_COLORS[day]}` }}>
                          <div style={{ fontSize: 12, fontWeight: 700 }}>{s.startTime} – {s.endTime}</div>
                          <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{s.subject}</div>
                          {s.teacherName && <div style={{ fontSize: 11, color: 'var(--text3)' }}>👨‍🏫 {s.teacherName}</div>}
                          {s.room && <div style={{ fontSize: 11, color: 'var(--text3)' }}>🚪 {s.room}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 720 }}>
            <div className="modal-header">
              <h3 className="modal-title">{editId ? '✏️ Edit Timetable' : '+ Create Timetable'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-grid" style={{ marginBottom: 20 }}>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <select className="form-select" value={year} onChange={e => setYear(e.target.value)}>
                    {[1,2,3,4].map(y => <option key={y} value={y}>Year {y}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Session</label><input className="form-input" value={session} onChange={e => setSession(e.target.value)} placeholder="2024-2025" required /></div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label">Department (optional)</label><input className="form-input" value={department} onChange={e => setDepartment(e.target.value)} placeholder="CS, IT, ME... (leave blank for all)" /></div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>📋 Periods ({slots.length})</div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={addSlot}>+ Add Period</button>
              </div>

              <div style={{ maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 4 }}>
                {slots.map((s, i) => (
                  <div key={i} style={{ background: 'var(--glass)', border: `1px solid ${DAY_COLORS[s.day] || 'var(--border)'}30`, borderLeft: `3px solid ${DAY_COLORS[s.day] || 'var(--purple)'}`, borderRadius: 10, padding: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: DAY_COLORS[s.day] || 'var(--purple2)' }}>Period {i + 1}</div>
                      {slots.length > 1 && <button type="button" onClick={() => removeSlot(i)} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 16 }}>✕</button>}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 10 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Day</label>
                        <select className="form-select" value={s.day} onChange={e => updateSlot(i, 'day', e.target.value)}>
                          {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Start</label>
                        <input className="form-input" type="time" value={s.startTime} onChange={e => updateSlot(i, 'startTime', e.target.value)} required />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">End</label>
                        <input className="form-input" type="time" value={s.endTime} onChange={e => updateSlot(i, 'endTime', e.target.value)} required />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Subject</label>
                        <input className="form-input" value={s.subject} onChange={e => updateSlot(i, 'subject', e.target.value)} placeholder="Subject name" required />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Teacher</label>
                        <input className="form-input" value={s.teacherName} onChange={e => updateSlot(i, 'teacherName', e.target.value)} placeholder="Teacher name" />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Room</label>
                        <input className="form-input" value={s.room} onChange={e => updateSlot(i, 'room', e.target.value)} placeholder="e.g. B-204" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 16 }}>{editId ? '💾 Update Timetable' : '🚀 Save Timetable'}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}