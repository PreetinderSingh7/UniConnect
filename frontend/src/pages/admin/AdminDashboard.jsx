import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const QUICK_LINKS = [
  { to: '/admin/students', icon: '👥', title: 'Students', desc: 'Manage all students' },
  { to: '/admin/teachers', icon: '👨‍🏫', title: 'Teachers', desc: 'Manage teachers' },
  { to: '/admin/subjects', icon: '📚', title: 'Subjects', desc: 'Create subjects' },
  { to: '/admin/classrooms', icon: '🏛️', title: 'Classrooms', desc: 'Setup classrooms' },
  { to: '/admin/placements', icon: '💼', title: 'Placements', desc: 'Post opportunities' },
  { to: '/admin/timetable', icon: '📅', title: 'Timetable', desc: 'Upload schedules' },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showUniModal, setShowUniModal] = useState(false);
  const [showGroupChats, setShowGroupChats] = useState(false);
  const [pendingTeachers, setPendingTeachers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [groupChats, setGroupChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [notifForm, setNotifForm] = useState({ title: '', message: '', type: 'announcement', targetRole: 'all' });
  const [uniForm, setUniForm] = useState({ name: '', address: '', email: '', phone: '', adminName: '', adminEmail: '', adminPassword: '', customCode: '' });
  const [sessionInput, setSessionInput] = useState('');
  const { user, university } = useAuth();

  useEffect(() => {
    fetchStats();
    fetchPending();
    fetchNotifications();
  }, []);

  const fetchStats = async () => {
    try { const { data } = await api.get('/admin/stats'); setStats(data); } catch {}
    finally { setLoading(false); }
  };
  const fetchPending = async () => {
    try { const { data } = await api.get('/admin/teachers?pending=true'); setPendingTeachers(data); } catch {}
  };
  const fetchNotifications = async () => {
    try { const { data } = await api.get('/admin/notifications'); setNotifications(data); } catch {}
  };
  const fetchGroupChats = async () => {
    try { const { data } = await api.get('/admin/group-chats'); setGroupChats(data); setShowGroupChats(true); } catch { toast.error('Failed to load group chats'); }
  };
  const fetchChatMessages = async (classroomId) => {
    try { const { data } = await api.get(`/admin/group-chats/${classroomId}/messages`); setChatMessages(data); } catch {}
  };

  const approveTeacher = async (id) => {
    try { const { data } = await api.post(`/admin/teachers/${id}/approve`); toast.success(data.message); fetchPending(); fetchStats(); } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };
  const rejectTeacher = async (id) => {
    if (!confirm('Reject and delete this teacher registration?')) return;
    try { await api.delete(`/admin/teachers/${id}/reject`); toast.success('Rejected'); fetchPending(); } catch {}
  };

  const handleCreateNotif = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/notifications', notifForm); toast.success('Sent!'); setNotifForm({ title: '', message: '', type: 'announcement', targetRole: 'all' }); fetchNotifications(); } catch {}
  };

  const handleCreateUni = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/universities', uniForm);
      toast.success(`✅ "${data.universityName}" created! Code: ${data.universityCode}`);
      setShowUniModal(false); setUniForm({ name: '', address: '', email: '', phone: '', adminName: '', adminEmail: '', adminPassword: '', customCode: '' });
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleUpdateSession = async (e) => {
    e.preventDefault();
    if (!sessionInput.trim()) return;
    try { await api.put('/admin/university/session', { session: sessionInput }); toast.success(`Session updated to ${sessionInput}`); } catch {}
  };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="dash-header">
            <p className="dash-greeting">Admin Dashboard</p>
            <h1 className="dash-name">Hello, {user?.name?.split(' ')[0]} 👋</h1>
            <p className="dash-meta">{university?.name} • Code: <strong style={{ color: 'var(--cyan)' }}>{university?.code}</strong></p>
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 16, marginBottom: 28 }}>
            {[
              { key: 'students', label: 'Students', icon: '👥', color: 'purple' },
              { key: 'teachers', label: 'Teachers', icon: '👨‍🏫', color: 'cyan' },
              { key: 'classrooms', label: 'Classrooms', icon: '🏛️', color: 'pink' },
              { key: 'subjects', label: 'Subjects', icon: '📚', color: 'green' },
              { key: 'pendingTeachers', label: 'Pending', icon: '⏳', color: 'yellow' },
            ].map(s => (
              <div key={s.key} className="stat-card">
                <div className={`stat-icon ${s.color}`}>{s.icon}</div>
                <div>
                  <div className="stat-value" style={{ color: s.key === 'pendingTeachers' && stats[s.key] > 0 ? 'var(--yellow)' : undefined }}>{loading ? '—' : (stats[s.key] ?? 0)}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Pending Teacher Approvals */}
          {pendingTeachers.length > 0 && (
            <div className="card" style={{ marginBottom: 24, border: '1px solid rgba(245,158,11,0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <span style={{ fontSize: 20 }}>⏳</span>
                <div><div style={{ fontWeight: 800, fontSize: 16 }}>Pending Teacher Approvals</div><div style={{ fontSize: 13, color: 'var(--text3)' }}>{pendingTeachers.length} waiting • Approving auto-creates their classrooms</div></div>
              </div>
              {pendingTeachers.map(t => (
                <div key={t._id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16, color: '#fff', flexShrink: 0 }}>{t.name.charAt(0)}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{t.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>{t.email} {t.department && `• ${t.department}`}</div>
                    {t.teacherAssignments?.length > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--cyan)', marginTop: 3 }}>
                        Years: {t.teacherAssignments.map(a => `Y${a.year}(${a.sections?.join(',') || 'All'})`).join(' • ')}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-success btn-sm" onClick={() => approveTeacher(t._id)}>✅ Approve</button>
                    <button className="btn btn-danger btn-sm" onClick={() => rejectTeacher(t._id)}>❌ Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Links */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="section-header">
              <div><div className="section-title">Quick Actions</div></div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={fetchGroupChats}>💬 Group Chats</button>
                <button className="btn btn-primary btn-sm" onClick={() => setShowUniModal(true)}>🏫 Add University</button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 12 }}>
              {QUICK_LINKS.map(l => (
                <Link key={l.to} to={l.to} style={{ textDecoration: 'none' }}>
                  <div className="card card-sm" style={{ cursor: 'pointer', textAlign: 'center', height: '100%' }}>
                    <div style={{ fontSize: 28, marginBottom: 8 }}>{l.icon}</div>
                    <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 3 }}>{l.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)' }}>{l.desc}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="grid-2" style={{ marginBottom: 24 }}>
            {/* Notifications */}
            <div className="card">
              <div className="section-title" style={{ marginBottom: 16 }}>📣 Send Notification</div>
              <form onSubmit={handleCreateNotif}>
                <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={notifForm.title} onChange={e => setNotifForm(p => ({ ...p, title: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Message</label><textarea className="form-textarea" style={{ minHeight: 72 }} value={notifForm.message} onChange={e => setNotifForm(p => ({ ...p, message: e.target.value }))} required /></div>
                <div className="form-grid">
                  <div className="form-group"><label className="form-label">Type</label>
                    <select className="form-select" value={notifForm.type} onChange={e => setNotifForm(p => ({ ...p, type: e.target.value }))}>
                      <option value="announcement">Announcement</option>
                      <option value="event">Event</option>
                      <option value="placement">Placement</option>
                    </select></div>
                  <div className="form-group"><label className="form-label">Target</label>
                    <select className="form-select" value={notifForm.targetRole} onChange={e => setNotifForm(p => ({ ...p, targetRole: e.target.value }))}>
                      <option value="all">All</option>
                      <option value="student">Students</option>
                      <option value="teacher">Teachers</option>
                    </select></div>
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>📣 Send</button>
              </form>
            </div>

            {/* Session Update */}
            <div className="card">
              <div className="section-title" style={{ marginBottom: 16 }}>🔄 Update Session</div>
              <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 16 }}>Current: <strong style={{ color: 'var(--cyan)' }}>{university?.activeSession || 'Not set'}</strong></p>
              <form onSubmit={handleUpdateSession}>
                <div className="form-group"><label className="form-label">New Session</label><input className="form-input" value={sessionInput} onChange={e => setSessionInput(e.target.value)} placeholder="e.g. 2025-2026" required /></div>
                <button type="submit" className="btn btn-secondary" style={{ width: '100%' }}>🔄 Update Session</button>
              </form>
              <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
                <div className="section-title" style={{ marginBottom: 12, fontSize: 15 }}>📋 Recent Notifications</div>
                {notifications.slice(0, 4).map(n => (
                  <div key={n._id} className="activity-item" style={{ marginBottom: 8 }}>
                    <div className="activity-dot" style={{ background: n.type === 'placement' ? 'var(--purple)' : 'var(--green)' }} />
                    <div className="activity-content">
                      <div className="activity-title" style={{ fontSize: 13 }}>{n.title}</div>
                      <div className="activity-sub">{n.message.slice(0, 60)}...</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Group Chats Modal */}
      {showGroupChats && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) { setShowGroupChats(false); setSelectedChat(null); } }}>
          <div className="modal" style={{ maxWidth: 800, height: '80vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h3 className="modal-title">💬 Group Chats</h3>
              <button className="modal-close" onClick={() => { setShowGroupChats(false); setSelectedChat(null); }}>✕</button>
            </div>
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden', gap: 12 }}>
              {/* Chat list */}
              <div style={{ width: 260, borderRight: '1px solid var(--border)', overflowY: 'auto', paddingRight: 8 }}>
                {groupChats.map(c => (
                  <div key={c._id} onClick={() => { setSelectedChat(c); fetchChatMessages(c._id); }}
                    style={{ padding: '10px 12px', borderRadius: 10, cursor: 'pointer', marginBottom: 4, background: selectedChat?._id === c._id ? 'rgba(124,58,237,0.15)' : 'transparent', border: selectedChat?._id === c._id ? '1px solid rgba(124,58,237,0.3)' : '1px solid transparent', transition: 'all 0.2s' }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{c.subject?.name || c.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)' }}>Y{c.year} {c.section && `Sec ${c.section}`} • {c.msgCount || 0} msgs</div>
                    {c.lastMsg && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.lastMsg.sender?.name}: {c.lastMsg.content || '📷 Image'}</div>}
                  </div>
                ))}
              </div>
              {/* Messages */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '0 4px' }}>
                {!selectedChat ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text3)', flexDirection: 'column', gap: 8 }}>
                    <span style={{ fontSize: 36 }}>💬</span>
                    <p>Select a group to view chats</p>
                  </div>
                ) : chatMessages.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>No messages yet</div>
                ) : (
                  chatMessages.map(m => (
                    <div key={m._id} style={{ marginBottom: 10, padding: '8px 12px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 700 }}>{m.sender?.name}</span>
                        <span className={`badge ${m.sender?.role === 'teacher' ? 'badge-cyan' : 'badge-purple'}`} style={{ fontSize: 9 }}>{m.sender?.role}</span>
                        <span style={{ fontSize: 10, color: 'var(--text3)', marginLeft: 'auto' }}>{new Date(m.createdAt).toLocaleString()}</span>
                      </div>
                      {m.imageData ? <img src={m.imageData} alt="" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 6 }} /> : <p style={{ fontSize: 13, margin: 0 }}>{m.content}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add University Modal */}
      {showUniModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowUniModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">🏫 Add New University</h3>
              <button className="modal-close" onClick={() => setShowUniModal(false)}>✕</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--cyan)', marginBottom: 20 }}>Each university gets isolated data, its own code, and admin account.</p>
            <form onSubmit={handleCreateUni}>
              <div className="form-group">
                <label className="form-label">University Code <span style={{ color: 'var(--red)' }}>*</span></label>
                <input className="form-input uni-code-input" value={uniForm.customCode} onChange={e => setUniForm(p => ({ ...p, customCode: e.target.value.toUpperCase() }))} placeholder="e.g. MIT-2024" required />
              </div>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">University Name <span style={{ color: 'var(--red)' }}>*</span></label><input className="form-input" value={uniForm.name} onChange={e => setUniForm(p => ({ ...p, name: e.target.value }))} required /></div>
                <div className="form-group"><label className="form-label">Official Email</label><input className="form-input" type="email" value={uniForm.email} onChange={e => setUniForm(p => ({ ...p, email: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={uniForm.phone} onChange={e => setUniForm(p => ({ ...p, phone: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={uniForm.address} onChange={e => setUniForm(p => ({ ...p, address: e.target.value }))} /></div>
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginTop: 4 }}>
                <p style={{ fontSize: 13, color: 'var(--purple2)', fontWeight: 700, marginBottom: 14 }}>🔑 Admin Account for this University</p>
                <div className="form-grid">
                  <div className="form-group"><label className="form-label">Admin Name <span style={{ color: 'var(--red)' }}>*</span></label><input className="form-input" value={uniForm.adminName} onChange={e => setUniForm(p => ({ ...p, adminName: e.target.value }))} required /></div>
                  <div className="form-group"><label className="form-label">Admin Email <span style={{ color: 'var(--red)' }}>*</span></label><input className="form-input" type="email" value={uniForm.adminEmail} onChange={e => setUniForm(p => ({ ...p, adminEmail: e.target.value }))} required /></div>
                  <div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label">Admin Password <span style={{ color: 'var(--red)' }}>*</span></label><input className="form-input" type="password" value={uniForm.adminPassword} onChange={e => setUniForm(p => ({ ...p, adminPassword: e.target.value }))} required /></div>
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>🚀 Create University</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}