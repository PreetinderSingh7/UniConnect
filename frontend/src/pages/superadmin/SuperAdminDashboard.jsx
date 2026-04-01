import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import toast from 'react-hot-toast';

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState({});
  const [universities, setUniversities] = useState([]);
  const [activity, setActivity] = useState({ recentUsers: [], recentMessages: [] });
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedUni, setSelectedUni] = useState(null);
  const [uniDetail, setUniDetail] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '', customCode: '', email: '', phone: '', address: '',
    adminName: '', adminEmail: '', adminPassword: '',
  });

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [statsRes, uniRes, actRes] = await Promise.all([
        api.get('/superadmin/stats'),
        api.get('/superadmin/universities'),
        api.get('/superadmin/activity'),
      ]);
      setStats(statsRes.data);
      setUniversities(uniRes.data);
      setActivity(actRes.data);
    } catch (e) {
      toast.error('Failed to load super admin data');
    } finally { setLoading(false); }
  };

  const fetchUniDetail = async (code) => {
    try {
      const { data } = await api.get(`/superadmin/universities/${code}`);
      setUniDetail(data);
      setSelectedUni(code);
    } catch { toast.error('Failed to load university data'); }
  };

  const deactivateUni = async (code) => {
    if (!confirm(`Deactivate university ${code}? This will restrict access.`)) return;
    try { await api.delete(`/superadmin/universities/${code}`); toast.success('Deactivated'); fetchAll(); } catch {}
  };

  const handleCreateUni = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/superadmin/universities', createForm);
      toast.success(`✅ "${data.universityName}" created! Code: ${data.universityCode}`);
      setShowCreateModal(false);
      setCreateForm({ name: '', customCode: '', email: '', phone: '', address: '', adminName: '', adminEmail: '', adminPassword: '' });
      fetchAll();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="dash-header">
            <p className="dash-greeting">Super Admin</p>
            <h1 className="dash-name">Platform Overview 🌐</h1>
            <p className="dash-meta">Full platform visibility • All universities</p>
          </div>

          {/* Platform Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 14, marginBottom: 28 }}>
            {[
              { icon: '🏫', label: 'Universities', val: stats.totalUniversities ?? 0, color: 'purple' },
              { icon: '👥', label: 'Students', val: stats.totalStudents ?? 0, color: 'cyan' },
              { icon: '👨‍🏫', label: 'Teachers', val: stats.totalTeachers ?? 0, color: 'green' },
              { icon: '🏛️', label: 'Classrooms', val: stats.totalClassrooms ?? 0, color: 'pink' },
              { icon: '💬', label: 'Messages', val: stats.totalMessages ?? 0, color: 'yellow' },
              { icon: '⏳', label: 'Pending', val: stats.pendingTeachers ?? 0, color: 'red' },
            ].map(s => (
              <div key={s.label} className="stat-card">
                <div className={`stat-icon ${s.color}`}>{s.icon}</div>
                <div><div className="stat-value">{loading ? '—' : s.val}</div><div className="stat-label">{s.label}</div></div>
              </div>
            ))}
          </div>

          {/* Tabs + Create Button */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              {[['overview', '🏫 Universities'], ['activity', '📋 Activity']].map(([t, l]) => (
                <button key={t} onClick={() => setActiveTab(t)} className={`btn btn-sm ${activeTab === t ? 'btn-primary' : 'btn-secondary'}`}>{l}</button>
              ))}
            </div>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>🏫 + New University</button>
          </div>

          {activeTab === 'overview' && (
            <div>
              {selectedUni && uniDetail ? (
                /* University Detail View */
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div>
                      <h2 style={{ fontWeight: 800, marginBottom: 4 }}>{uniDetail.university.name}</h2>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <span className="badge badge-cyan">{uniDetail.university.code}</span>
                        <span className="badge badge-green">{uniDetail.university.activeSession}</span>
                      </div>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={() => { setSelectedUni(null); setUniDetail(null); }}>← Back to All</button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 12, marginBottom: 24 }}>
                    {[
                      ['👥', 'Students', uniDetail.students.length],
                      ['👨‍🏫', 'Teachers', uniDetail.teachers.length],
                      ['🏛️', 'Classrooms', uniDetail.classrooms.length],
                      ['📚', 'Subjects', uniDetail.subjects.length],
                    ].map(([icon, label, val]) => (
                      <div key={label} className="card" style={{ textAlign: 'center', padding: 16 }}>
                        <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
                        <div style={{ fontSize: 22, fontWeight: 800 }}>{val}</div>
                        <div style={{ fontSize: 12, color: 'var(--text3)' }}>{label}</div>
                      </div>
                    ))}
                  </div>

                  <div className="grid-2">
                    <div className="card">
                      <div style={{ fontWeight: 700, marginBottom: 12, color: 'var(--cyan)' }}>👥 Students</div>
                      {[1, 2, 3, 4].map(y => {
                        const ys = uniDetail.students.filter(s => s.year === y);
                        if (!ys.length) return null;
                        return (
                          <div key={y} style={{ marginBottom: 12 }}>
                            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--purple2)', marginBottom: 6 }}>Year {y} ({ys.length})</div>
                            {ys.slice(0, 6).map(s => (
                              <div key={s._id} style={{ fontSize: 13, padding: '4px 0', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                                <span>{s.name}</span>
                                <span style={{ color: 'var(--text3)', fontSize: 11 }}>Sec {s.section} • {s.rollNumber}</span>
                              </div>
                            ))}
                            {ys.length > 6 && <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>+{ys.length - 6} more</p>}
                          </div>
                        );
                      })}
                    </div>
                    <div className="card">
                      <div style={{ fontWeight: 700, marginBottom: 12, color: 'var(--purple2)' }}>👨‍🏫 Teachers</div>
                      {uniDetail.teachers.map(t => (
                        <div key={t._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                          <span style={{ fontSize: 13 }}>{t.name}</span>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <span className={`badge ${t.isApproved ? 'badge-green' : 'badge-yellow'}`} style={{ fontSize: 9 }}>{t.isApproved ? 'Active' : 'Pending'}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* Universities List */
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {universities.map(u => (
                    <div key={u._id} className="card" style={{ padding: 20 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                            <div style={{ fontSize: 18, fontWeight: 800 }}>{u.name}</div>
                            <span className="badge badge-cyan">{u.code}</span>
                            <span className="badge badge-green">{u.activeSession}</span>
                          </div>
                          <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 10 }}>
                            Admin: <strong style={{ color: 'var(--text)' }}>{u.admin?.name || '—'}</strong> • {u.admin?.email}
                          </div>
                          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                            {[['👥', u.stats?.students, 'Students'], ['👨‍🏫', u.stats?.teachers, 'Teachers'], ['🏛️', u.stats?.classrooms, 'Classrooms']].map(([icon, val, label]) => (
                              <div key={label} style={{ textAlign: 'center' }}>
                                <div style={{ fontWeight: 800, fontSize: 18 }}>{val ?? 0}</div>
                                <div style={{ fontSize: 11, color: 'var(--text3)' }}>{icon} {label}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexDirection: 'column' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => fetchUniDetail(u.code)}>🔍 View Data</button>
                          <button className="btn btn-danger btn-sm" onClick={() => deactivateUni(u.code)}>⛔ Deactivate</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="grid-2">
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 16, color: 'var(--cyan)' }}>🆕 Recent Registrations</div>
                {activity.recentUsers.map(u => (
                  <div key={u._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text3)' }}>{u.universityCode} • {u.role}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span className={`badge ${u.role === 'teacher' ? (u.isApproved ? 'badge-green' : 'badge-yellow') : 'badge-cyan'}`} style={{ fontSize: 9 }}>
                        {u.role === 'teacher' ? (u.isApproved ? 'approved' : 'pending') : 'student'}
                      </span>
                      <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>{new Date(u.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="card">
                <div style={{ fontWeight: 700, marginBottom: 16, color: 'var(--purple2)' }}>💬 Recent Messages</div>
                {activity.recentMessages.map(m => (
                  <div key={m._id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{m.sender?.name}</span>
                      <span style={{ fontSize: 10, color: 'var(--text3)' }}>{m.sender?.universityCode}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.imageData ? '📷 Image' : m.content}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create University Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">🏫 Create New University</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--cyan)', marginBottom: 20 }}>Each university gets its own isolated data, admin, and university code.</p>
            <form onSubmit={handleCreateUni}>
              <div className="form-group">
                <label className="form-label">University Code <span style={{ color: 'var(--red)' }}>*</span></label>
                <input className="form-input uni-code-input"
                  value={createForm.customCode}
                  onChange={e => setCreateForm(p => ({ ...p, customCode: e.target.value.toUpperCase() }))}
                  placeholder="e.g. CHITKARA-2024"
                  required />
                <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>This is the login code for all users of this university</p>
              </div>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">University Name <span style={{ color: 'var(--red)' }}>*</span></label><input className="form-input" value={createForm.name} onChange={e => setCreateForm(p => ({ ...p, name: e.target.value }))} placeholder="Chitkara University" required /></div>
                <div className="form-group"><label className="form-label">Official Email</label><input className="form-input" type="email" value={createForm.email} onChange={e => setCreateForm(p => ({ ...p, email: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={createForm.phone} onChange={e => setCreateForm(p => ({ ...p, phone: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={createForm.address} onChange={e => setCreateForm(p => ({ ...p, address: e.target.value }))} /></div>
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginTop: 8 }}>
                <p style={{ fontSize: 13, color: 'var(--purple2)', fontWeight: 700, marginBottom: 14 }}>🔑 Admin Account for this University</p>
                <div className="form-grid">
                  <div className="form-group"><label className="form-label">Admin Name <span style={{ color: 'var(--red)' }}>*</span></label><input className="form-input" value={createForm.adminName} onChange={e => setCreateForm(p => ({ ...p, adminName: e.target.value }))} required /></div>
                  <div className="form-group"><label className="form-label">Admin Email <span style={{ color: 'var(--red)' }}>*</span></label><input className="form-input" type="email" value={createForm.adminEmail} onChange={e => setCreateForm(p => ({ ...p, adminEmail: e.target.value }))} required /></div>
                  <div className="form-group" style={{ gridColumn: '1/-1' }}><label className="form-label">Admin Password <span style={{ color: 'var(--red)' }}>*</span></label><input className="form-input" type="password" value={createForm.adminPassword} onChange={e => setCreateForm(p => ({ ...p, adminPassword: e.target.value }))} required /></div>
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