import { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import '../../styles/hostel.css';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const PRIORITY_COLOR = { low: 'green', medium: 'yellow', high: 'orange', urgent: 'red' };
const COMPLAINT_ICONS = { maintenance: '🔧', cleanliness: '🧹', electrical: '⚡', plumbing: '🔧', internet: '📶', security: '🔒', noise: '🔊', food: '🍽️', other: '📋' };

export default function WardenDashboard() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [hostel, setHostel] = useState(null);
  const [students, setStudents] = useState([]);
  const [gatePasses, setGatePasses] = useState([]);
  const [applications, setApplications] = useState([]);
  const [payments, setPayments] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [rooms, setRooms] = useState({ rooms: [], occupied: {} });
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [gpFilter, setGpFilter] = useState('pending');
  const [appFilter, setAppFilter] = useState('pending');
  const [complaintFilter, setComplaintFilter] = useState('open');
  const [showPayModal, setShowPayModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showEditHostelModal, setShowEditHostelModal] = useState(false);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [saving, setSaving] = useState(false);
  const [payForm, setPayForm] = useState({ type: 'monthly', amount: '', month: MONTHS[new Date().getMonth()], year: new Date().getFullYear(), paymentMethod: 'cash', transactionId: '', notes: '' });
  const [roomForm, setRoomForm] = useState({ applicationId: '', roomNumber: '' });
  const [editHostelForm, setEditHostelForm] = useState({});
  const [complaintNote, setComplaintNote] = useState('');
  const [complaintStatus, setComplaintStatus] = useState('in_progress');
  const { user } = useAuth();
  const [roomSearch, setRoomSearch] = useState('');
const [selectedRoom, setSelectedRoom] = useState(null);
const [showRoomDetailModal, setShowRoomDetailModal] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, hRes, stRes] = await Promise.all([
        api.get('/hostel/warden/stats'),
        api.get('/hostel/warden/hostel'),
        api.get('/hostel/warden/students'),
      ]);
      setStats(sRes.data);
      setHostel(hRes.data);
      setStudents(stRes.data);
      if (hRes.data) setEditHostelForm({ description: hRes.data.description || '', contactPhone: hRes.data.contactPhone || '', totalRooms: hRes.data.totalRooms || 0, totalCapacity: hRes.data.totalCapacity || 0, rules: (hRes.data.rules || []).join('\n') });
    } catch (e) { toast.error('Failed to load dashboard data'); }
    finally { setLoading(false); }
  }, []);

  const fetchTabData = useCallback(async () => {
    try {
      if (tab === 'gatepasses') {
        const { data } = await api.get('/gatepass');
        setGatePasses(data);
      } else if (tab === 'applications') {
        const { data } = await api.get('/hostel/warden/applications');
        setApplications(data);
      } else if (tab === 'payments') {
        const { data } = await api.get('/hostel/warden/payments');
        setPayments(data);
      } else if (tab === 'complaints') {
        const { data } = await api.get('/hostel/warden/complaints');
        setComplaints(data);
      } else if (tab === 'documents') {
        const { data } = await api.get('/hostel/warden/documents');
        setDocuments(data);
      } else if (tab === 'rooms') {
        const { data } = await api.get('/hostel/warden/rooms');
        setRooms(data);
      }
    } catch {}
  }, [tab]);

  useEffect(() => { fetchAll(); }, []);
  useEffect(() => { fetchTabData(); }, [tab]);

  const approveGP = async (id) => {
    const remarks = prompt('Remarks for student (optional):') || '';
    try {
      await api.put(`/gatepass/${id}/approve`, { remarks });
      toast.success('Gate pass approved! Email sent to student.');
      fetchTabData();
      fetchAll();
    } catch { toast.error('Failed'); }
  };

  const rejectGP = async (id) => {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;
    try {
      await api.put(`/gatepass/${id}/reject`, { rejectionReason: reason });
      toast.success('Rejected');
      fetchTabData();
      fetchAll();
    } catch { toast.error('Failed'); }
  };

  const approveApp = async (id) => {
    const room = prompt('Assign room number:') || '';
    const remarks = prompt('Any remarks for student (optional):') || '';
    try {
      await api.put(`/hostel/warden/applications/${id}/approve`, { roomNumber: room, remarks });
      toast.success('Application approved! Student notified via email.');
      fetchTabData();
      fetchAll();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const rejectApp = async (id) => {
    const reason = prompt('Rejection reason:');
    if (!reason) return;
    try {
      await api.put(`/hostel/warden/applications/${id}/reject`, { rejectionReason: reason });
      toast.success('Rejected');
      fetchTabData();
      fetchAll();
    } catch { toast.error('Failed'); }
  };

  const checkoutStudent = async (appId) => {
    const reason = prompt('Reason for checkout:') || 'Warden checkout';
    if (!confirm(`Checkout this student? Reason: ${reason}`)) return;
    try {
      await api.put(`/hostel/warden/applications/${appId}/checkout`, { checkoutReason: reason });
      toast.success('Student checked out');
      fetchTabData();
      fetchAll();
    } catch { toast.error('Failed'); }
  };

  const recordPayment = async () => {
    if (!selectedStudent) return;
    setSaving(true);
    try {
      await api.post('/hostel/warden/payments', {
        ...payForm,
        studentId: selectedStudent.student._id,
        hostelApplicationId: selectedStudent._id,
      });
      toast.success('Payment recorded! Receipt sent via email.');
      setShowPayModal(false);
      fetchTabData();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const assignRoom = async () => {
    setSaving(true);
    try {
      await api.put('/hostel/warden/assign-room', roomForm);
      toast.success('Room assigned! Student notified.');
      setShowRoomModal(false);
      fetchTabData();
      fetchAll();
    } catch { toast.error('Failed'); }
    finally { setSaving(false); }
  };

  const updateHostel = async () => {
    setSaving(true);
    try {
      await api.put('/hostel/warden/hostel', {
        ...editHostelForm,
        rules: editHostelForm.rules.split('\n').filter(r => r.trim()),
      });
      toast.success('Hostel details updated!');
      setShowEditHostelModal(false);
      fetchAll();
    } catch { toast.error('Failed'); }
    finally { setSaving(false); }
  };

  const updateComplaint = async () => {
    if (!selectedComplaint) return;
    setSaving(true);
    try {
      await api.put(`/hostel/warden/complaints/${selectedComplaint._id}`, {
        status: complaintStatus,
        wardenNote: complaintNote,
      });
      toast.success('Complaint updated! Student notified.');
      setShowComplaintModal(false);
      fetchTabData();
      fetchAll();
    } catch { toast.error('Failed'); }
    finally { setSaving(false); }
  };

  const verifyDocument = async (docId, status) => {
    try {
      await api.put(`/hostel/warden/documents/${docId}`, { status });
      toast.success(`Document ${status}`);
      fetchTabData();
    } catch { toast.error('Failed'); }
  };

  const gpStatus = { pending: 'yellow', approved: 'green', rejected: 'red', used: 'blue', expired: 'purple' };
  const gpIcon = { day: '🌅', overnight: '🌙', weekend: '📅', emergency: '🚨' };
  const filteredGPs = gpFilter === 'all' ? gatePasses : gatePasses.filter(g => g.status === gpFilter);
  const filteredApps = appFilter === 'all' ? applications : applications.filter(a => a.status === appFilter);
  const filteredComplaints = complaintFilter === 'all' ? complaints : complaints.filter(c => c.status === complaintFilter);

  const TABS = [
    ['overview', '👥', 'Students'],
    ['rooms', '🏠', 'Rooms'],
    ['gatepasses', '🎫', 'Gate Passes'],
    ['applications', '📋', 'Applications'],
    ['payments', '💳', 'Payments'],
    ['complaints', '🔧', 'Complaints'],
    ['documents', '📄', 'Documents'],
  ];

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar title="Warden Panel" onMenuClick={() => setMobileOpen(true)} />
        <div className="page-body">

          {/* Header */}
          <div className="dash-header">
            <div className="dash-greeting">Hostel Management</div>
            <div className="dash-name" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              👮 Warden Panel
              {hostel && (
                <button className="btn btn-secondary btn-sm" onClick={() => setShowEditHostelModal(true)}>
                  ✏️ Edit Hostel
                </button>
              )}
            </div>
            <div className="dash-meta">{hostel ? `${hostel.name} · ${hostel.type}` : 'Loading hostel...'}</div>
          </div>

          {!hostel && !loading ? (
            <div className="empty-state">
              <div className="empty-state-icon">🏠</div>
              <h3>No Hostel Assigned</h3>
              <p>Please contact the admin to assign you a hostel.</p>
            </div>
          ) : hostel ? (
            <>
              {/* Hostel Banner */}
              <div className="warden-hostel-banner" style={{ marginBottom: 24 }}>
                <div>
                  <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 4 }}>Your Hostel</div>
                  <div style={{ fontSize: 28, fontWeight: 900, fontFamily: 'Space Grotesk' }}>{hostel.name}</div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
                    <span className={`hostel-type-badge hostel-type-${hostel.type}`}>{hostel.type}</span>
                    <span style={{ fontSize: 13, color: 'var(--text3)' }}>₹{hostel.monthlyFee?.toLocaleString()}/month</span>
                    {hostel.contactPhone && <span style={{ fontSize: 13, color: 'var(--text3)' }}>📞 {hostel.contactPhone}</span>}
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              {stats && (
                <div className="stats-grid" style={{ marginBottom: 24 }}>
                  {[
                    { icon: '👥', label: 'Residents', val: stats.totalStudents || 0, color: 'blue' },
                    { icon: '📋', label: 'Pending Apps', val: stats.pendingApplications || 0, color: stats.pendingApplications > 0 ? 'yellow' : 'green' },
                    { icon: '🎫', label: 'Gate Passes', val: stats.pendingGatePasses || 0, color: stats.pendingGatePasses > 0 ? 'yellow' : 'green' },
                    { icon: '💳', label: 'Pending Fees', val: stats.pendingPayments || 0, color: stats.pendingPayments > 0 ? 'red' : 'green' },
                    { icon: '🔧', label: 'Complaints', val: stats.openComplaints || 0, color: stats.openComplaints > 0 ? 'orange' : 'green' },
                    { icon: '📄', label: 'Docs Review', val: stats.pendingDocuments || 0, color: 'purple' },
                  ].map((s, i) => (
                    <div key={i} className="stat-card">
                      <div className={`stat-icon ${s.color}`}>{s.icon}</div>
                      <div><div className="stat-value">{s.val}</div><div className="stat-label">{s.label}</div></div>
                    </div>
                  ))}
                </div>
              )}

              {/* Tabs */}
              <div style={{ display: 'flex', gap: 4, overflowX: 'auto', marginBottom: 24, paddingBottom: 4 }}>
                {TABS.map(([key, icon, label]) => (
                  <button key={key} onClick={() => setTab(key)}
                    className={`btn btn-sm ${tab === key ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ whiteSpace: 'nowrap' }}>
                    {icon} {label}
                    {key === 'gatepasses' && stats?.pendingGatePasses > 0 && (
                      <span style={{ background: 'var(--red)', color: '#fff', borderRadius: 10, padding: '1px 6px', fontSize: 10, marginLeft: 4 }}>{stats.pendingGatePasses}</span>
                    )}
                    {key === 'applications' && stats?.pendingApplications > 0 && (
                      <span style={{ background: 'var(--yellow)', color: '#000', borderRadius: 10, padding: '1px 6px', fontSize: 10, marginLeft: 4 }}>{stats.pendingApplications}</span>
                    )}
                    {key === 'complaints' && stats?.openComplaints > 0 && (
                      <span style={{ background: 'var(--orange)', color: '#fff', borderRadius: 10, padding: '1px 6px', fontSize: 10, marginLeft: 4 }}>{stats.openComplaints}</span>
                    )}
                  </button>
                ))}
              </div>

              {/* ── STUDENTS TAB ── */}
              {tab === 'overview' && (
                <>
                  <div className="section-header">
                    <div className="section-title">Current Residents ({students.length})</div>
                  </div>
                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr><th>Student</th><th>Roll No</th><th>Year/Sec</th><th>Room</th><th>Phone</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        {students.length === 0 ? (
                          <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text3)' }}>No residents yet</td></tr>
                        ) : students.map(app => (
                          <tr key={app._id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', overflow: 'hidden', flexShrink: 0 }}>
                                  {app.student?.avatar ? <img src={app.student.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : app.student?.name?.charAt(0)}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 600 }}>{app.student?.name}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{app.student?.email}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ fontSize: 13 }}>{app.student?.rollNumber || '—'}</td>
                            <td><span className="badge badge-blue">Y{app.student?.year}{app.student?.section}</span></td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span className={`badge ${app.roomNumber ? 'badge-green' : 'badge-yellow'}`}>{app.roomNumber || 'Unassigned'}</span>
                                <button className="btn btn-secondary btn-sm" onClick={() => { setRoomForm({ applicationId: app._id, roomNumber: app.roomNumber || '' }); setShowRoomModal(true); }} title="Assign room">🏠</button>
                              </div>
                            </td>
                            <td style={{ fontSize: 12 }}>{app.student?.phone || '—'}</td>
                            <td>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <button className="btn btn-success btn-sm" onClick={() => { setSelectedStudent(app); setShowPayModal(true); }}>💳</button>
                                <button className="btn btn-danger btn-sm" onClick={() => checkoutStudent(app._id)}>🚪</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* ── ROOMS TAB ── */}
              {/* {tab === 'rooms' && (
                <>
                  <div className="section-header">
                    <div>
                      <div className="section-title">Room Management</div>
                      <div className="section-subtitle">Visual overview of all rooms</div>
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
                      {[['🟢', 'Empty'], ['🔵', 'Occupied'], ['⬜', 'Available']].map(([icon, label]) => (
                        <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text3)' }}>{icon} {label}</span>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 12, marginBottom: 24 }}>
                    {Array.from({ length: rooms.totalRooms || 20 }, (_, i) => {
                      const roomNum = String(i + 1).padStart(3, '0');
                      const occupants = rooms.occupied?.[roomNum] || [];
                      const isOccupied = occupants.length > 0;
                      return (
                        <div key={roomNum} style={{
                          background: isOccupied ? 'rgba(59,130,246,0.1)' : 'rgba(16,185,129,0.08)',
                          border: `1px solid ${isOccupied ? 'rgba(59,130,246,0.3)' : 'rgba(16,185,129,0.2)'}`,
                          borderRadius: 'var(--radius2)', padding: '12px 10px', textAlign: 'center', cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                          title={isOccupied ? occupants.map(o => o.student?.name).join(', ') : 'Empty'}
                        >
                          <div style={{ fontSize: 20, marginBottom: 4 }}>{isOccupied ? '🛏️' : '🪟'}</div>
                          <div style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: 14 }}>{roomNum}</div>
                          <div style={{ fontSize: 10, color: isOccupied ? 'var(--blue)' : 'var(--green)', marginTop: 2 }}>
                            {isOccupied ? `${occupants.length} resident${occupants.length > 1 ? 's' : ''}` : 'Empty'}
                          </div>
                          {isOccupied && occupants.map(o => (
                            <div key={o.appId} style={{ fontSize: 9, color: 'var(--text3)', marginTop: 2 }}>
                              {o.student?.name?.split(' ')[0]}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>

                  <div className="card">
                    <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Unassigned Residents</div>
                    {students.filter(s => !s.roomNumber).length === 0 ? (
                      <div style={{ color: 'var(--green)', fontSize: 14 }}>✅ All residents have rooms assigned</div>
                    ) : students.filter(s => !s.roomNumber).map(app => (
                      <div key={app._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{app.student?.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text3)' }}>Preference: {app.roomPreference}</div>
                        </div>
                        <button className="btn btn-primary btn-sm" onClick={() => { setRoomForm({ applicationId: app._id, roomNumber: '' }); setShowRoomModal(true); }}>
                          Assign Room
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )} */}
              {tab === 'rooms' && (
  <>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
      <div>
        <div className="section-title">Room Management</div>
        <div className="section-subtitle">{Object.keys(rooms.occupied || {}).length} occupied of {rooms.totalRooms || 0} rooms</div>
      </div>
      <input className="form-input" placeholder="🔍 Search room number..." value={roomSearch}
        onChange={e => setRoomSearch(e.target.value)} style={{ maxWidth: 220 }} />
    </div>

    {/* Legend */}
    <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
      {[['🛏️', 'Occupied', 'rgba(59,130,246,0.2)', 'rgba(59,130,246,0.3)'], ['🪟', 'Empty', 'rgba(16,185,129,0.1)', 'rgba(16,185,129,0.2)']].map(([icon, l, bg, border]) => (
        <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <div style={{ width: 16, height: 16, borderRadius: 4, background: bg, border: `1px solid ${border}` }} />
          <span style={{ color: 'var(--text3)' }}>{icon} {l}</span>
        </div>
      ))}
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 10, marginBottom: 24 }}>
      {Array.from({ length: rooms.totalRooms || 20 }, (_, i) => {
        const roomNum = String(i + 1).padStart(3, '0');
        if (roomSearch && !roomNum.includes(roomSearch)) return null;
        const occupants = rooms.occupied?.[roomNum] || [];
        const isOccupied = occupants.length > 0;
        return (
          <div key={roomNum}
            onClick={() => { setSelectedRoom({ number: roomNum, occupants }); setShowRoomDetailModal(true); }}
            style={{ background: isOccupied ? 'rgba(59,130,246,0.12)' : 'rgba(16,185,129,0.06)', border: `1px solid ${isOccupied ? 'rgba(59,130,246,0.3)' : 'rgba(16,185,129,0.2)'}`, borderRadius: 12, padding: '12px 8px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s', position: 'relative' }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}>
            <div style={{ fontSize: 22, marginBottom: 4 }}>{isOccupied ? '🛏️' : '🪟'}</div>
            <div style={{ fontFamily: 'Space Grotesk', fontWeight: 900, fontSize: 15 }}>{roomNum}</div>
            <div style={{ fontSize: 10, color: isOccupied ? '#60a5fa' : '#34d399', marginTop: 2, fontWeight: 600 }}>
              {isOccupied ? `${occupants.length} resident${occupants.length > 1 ? 's' : ''}` : 'Empty'}
            </div>
            {isOccupied && (
              <div style={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: '50%', background: 'var(--blue)' }} />
            )}
          </div>
        );
      })}
    </div>

    {/* Unassigned residents */}
    {students.filter(s => !s.roomNumber).length > 0 && (
      <div className="card">
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--yellow)' }}>⚠️ Residents Without Room Assignment</div>
        {students.filter(s => !s.roomNumber).map(app => (
          <div key={app._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
            <div>
              <div style={{ fontWeight: 600 }}>{app.student?.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>Preference: {app.roomPreference}</div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => { setRoomForm({ applicationId: app._id, roomNumber: '' }); setShowRoomModal(true); }}>
              Assign Room
            </button>
          </div>
        ))}
      </div>
    )}
  </>
)}

              {/* ── GATE PASSES TAB ── */}
              {tab === 'gatepasses' && (
                <>
                  <div className="section-header">
                    <div className="section-title">Gate Passes ({filteredGPs.length})</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {['pending', 'approved', 'rejected', 'used', 'all'].map(f => (
                        <button key={f} className={`btn btn-sm ${gpFilter === f ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setGpFilter(f)}>
                          {f.charAt(0).toUpperCase() + f.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  {filteredGPs.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">🎫</div><p>No gate passes</p></div>
                  ) : filteredGPs.map(gp => (
                    <div key={gp._id} className="gatepass-card">
                      <div className="gatepass-header">
                        <div>
                          <div className="gatepass-number">#{gp.passNumber}</div>
                          <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>
                            {gpIcon[gp.type]} {gp.student?.name}
                            <span style={{ fontSize: 11, color: 'var(--text3)', marginLeft: 8 }}>{gp.student?.rollNumber}</span>
                          </div>
                        </div>
                        <span className={`badge badge-${gpStatus[gp.status] || 'blue'}`}>{gp.status}</span>
                      </div>
                      <div className="gatepass-reason">📍 {gp.destination} — {gp.reason}</div>
                      <div className="gatepass-info-grid">
                        <div className="gatepass-info-item"><label>Out</label><span>{new Date(gp.outDate).toLocaleDateString()} {gp.outTime}</span></div>
                        <div className="gatepass-info-item"><label>Return</label><span>{new Date(gp.returnDate).toLocaleDateString()} {gp.returnTime}</span></div>
                        <div className="gatepass-info-item"><label>Type</label><span>{gp.type}</span></div>
                        <div className="gatepass-info-item"><label>Contact</label><span>{gp.contactDuringLeave || '—'}</span></div>
                      </div>
                      {gp.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                          <button className="btn btn-success" style={{ flex: 1 }} onClick={() => approveGP(gp._id)}>✓ Approve & Notify</button>
                          <button className="btn btn-danger" style={{ flex: 1 }} onClick={() => rejectGP(gp._id)}>✗ Reject</button>
                        </div>
                      )}
                      {gp.status === 'approved' && (
                        <button className="btn btn-secondary btn-sm" style={{ marginTop: 10 }} onClick={async () => { await api.put(`/gatepass/${gp._id}/mark-used`); toast.success('Marked used'); fetchTabData(); }}>
                          Mark as Used
                        </button>
                      )}
                    </div>
                  ))}
                </>
              )}

              {/* ── APPLICATIONS TAB ── */}
              {tab === 'applications' && (
                <>
                  <div className="section-header">
                    <div className="section-title">Applications</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {['pending', 'approved', 'rejected', 'all'].map(f => (
                        <button key={f} className={`btn btn-sm ${appFilter === f ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setAppFilter(f)}>
                          {f.charAt(0).toUpperCase() + f.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr><th>Student</th><th>Room Pref</th><th>Emergency</th><th>Medical</th><th>Applied</th><th>Status</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        {filteredApps.length === 0 ? (
                          <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text3)' }}>No applications</td></tr>
                        ) : filteredApps.map(app => (
                          <tr key={app._id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{app.student?.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--text3)' }}>Y{app.student?.year}{app.student?.section} · {app.student?.phone}</div>
                            </td>
                            <td><span className="badge badge-blue">{app.roomPreference}</span></td>
                            <td style={{ fontSize: 12 }}>{app.emergencyContact}<br /><span style={{ color: 'var(--text3)' }}>{app.emergencyPhone}</span></td>
                            <td style={{ fontSize: 12, color: 'var(--text3)', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis' }}>{app.medicalInfo || '—'}</td>
                            <td style={{ fontSize: 12 }}>{new Date(app.appliedDate).toLocaleDateString()}</td>
                            <td><span className={`badge badge-${app.status === 'approved' ? 'green' : app.status === 'rejected' ? 'red' : 'yellow'}`}>{app.status}</span></td>
                            <td>
                              {app.status === 'pending' && (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button className="btn btn-success btn-sm" onClick={() => approveApp(app._id)}>✓</button>
                                  <button className="btn btn-danger btn-sm" onClick={() => rejectApp(app._id)}>✗</button>
                                </div>
                              )}
                              {app.status === 'approved' && (
                                <button className="btn btn-secondary btn-sm" onClick={() => checkoutStudent(app._id)}>🚪 Out</button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* ── PAYMENTS TAB ── */}
              {tab === 'payments' && (
                <>
                  <div className="section-header">
                    <div className="section-title">Payments ({payments.length})</div>
                  </div>
                  {payments.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">💳</div><p>No payments</p></div>
                  ) : payments.map(p => (
                    <div key={p._id} className="receipt-card">
                      <div className="receipt-header">
                        <div>
                          <div className="receipt-number">{p.receiptNumber}</div>
                          <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3 }}>{p.student?.name} · {p.student?.rollNumber}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div className="receipt-amount">₹{p.amount?.toLocaleString()}</div>
                          <span className={`badge badge-${p.status === 'paid' ? 'green' : p.status === 'overdue' ? 'red' : 'yellow'}`}>{p.status}</span>
                        </div>
                      </div>
                      <div className="receipt-body">
                        <div className="receipt-row"><span className="label">Type</span><span className="value">{p.type}</span></div>
                        <div className="receipt-row"><span className="label">Period</span><span className="value">{p.month} {p.year}</span></div>
                        <div className="receipt-row"><span className="label">Method</span><span className="value">{p.paymentMethod}</span></div>
                        {p.transactionId && <div className="receipt-row"><span className="label">TxnID</span><span className="value" style={{ fontFamily: 'monospace' }}>{p.transactionId}</span></div>}
                        {p.status === 'pending' && (
                          <button className="btn btn-success btn-sm" style={{ marginTop: 8 }} onClick={async () => {
                            await api.post('/hostel/warden/payments', { studentId: p.student._id, hostelApplicationId: p.hostelApplication, type: p.type, amount: p.amount, month: p.month, year: p.year, paymentMethod: 'verified' });
                            toast.success('Payment verified');
                            fetchTabData();
                          }}>✓ Verify Payment</button>
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}

              {/* ── COMPLAINTS TAB ── */}
              {tab === 'complaints' && (
                <>
                  <div className="section-header">
                    <div className="section-title">Complaints ({filteredComplaints.length})</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {['open', 'in_progress', 'resolved', 'all'].map(f => (
                        <button key={f} className={`btn btn-sm ${complaintFilter === f ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setComplaintFilter(f)}>
                          {f.replace('_', ' ').charAt(0).toUpperCase() + f.replace('_', ' ').slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  {filteredComplaints.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">✅</div><h3>No complaints</h3></div>
                  ) : filteredComplaints.map(c => (
                    <div key={c._id} className="card" style={{ marginBottom: 12, borderLeft: `4px solid var(--${PRIORITY_COLOR[c.priority] || 'blue'})` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                          <span style={{ fontSize: 24 }}>{COMPLAINT_ICONS[c.category]}</span>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 15 }}>{c.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--text3)' }}>{c.student?.name} · Room {c.roomNumber || 'TBD'}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                          <span className={`badge badge-${PRIORITY_COLOR[c.priority]}`}>{c.priority}</span>
                          <span className={`badge badge-${c.status === 'resolved' ? 'green' : c.status === 'in_progress' ? 'blue' : 'yellow'}`}>{c.status}</span>
                          {c.status !== 'resolved' && (
                            <button className="btn btn-secondary btn-sm" onClick={() => { setSelectedComplaint(c); setComplaintNote(c.wardenNote || ''); setComplaintStatus(c.status); setShowComplaintModal(true); }}>
                              Update
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6 }}>{c.description}</div>
                      {c.wardenNote && <div style={{ marginTop: 10, padding: '8px 12px', background: 'rgba(59,130,246,0.08)', borderRadius: 8, fontSize: 12, color: 'var(--text3)' }}>📝 Warden: {c.wardenNote}</div>}
                      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 8 }}>{new Date(c.createdAt).toLocaleDateString()}</div>
                    </div>
                  ))}
                </>
              )}

              {/* ── DOCUMENTS TAB ── */}
              {tab === 'documents' && (
                <>
                  <div className="section-header">
                    <div className="section-title">Student Documents ({documents.length})</div>
                  </div>
                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr><th>Student</th><th>Document</th><th>Type</th><th>Uploaded</th><th>Status</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        {documents.length === 0 ? (
                          <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text3)' }}>No documents</td></tr>
                        ) : documents.map(doc => (
                          <tr key={doc._id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{doc.student?.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--text3)' }}>{doc.student?.rollNumber}</div>
                            </td>
                            <td>{doc.name}</td>
                            <td><span className="badge badge-blue">{doc.type.replace('_', ' ')}</span></td>
                            <td style={{ fontSize: 12 }}>{new Date(doc.createdAt).toLocaleDateString()}</td>
                            <td><span className={`badge badge-${doc.status === 'verified' ? 'green' : doc.status === 'rejected' ? 'red' : 'yellow'}`}>{doc.status}</span></td>
                            <td>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <a href={doc.fileData} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">👁️ View</a>
                                {doc.status === 'pending' && (
                                  <>
                                    <button className="btn btn-success btn-sm" onClick={() => verifyDocument(doc._id, 'verified')}>✓</button>
                                    <button className="btn btn-danger btn-sm" onClick={() => verifyDocument(doc._id, 'rejected')}>✗</button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          ) : (
            loading && <div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading...</p></div>
          )}
        </div>
      </div>

      {/* ── PAYMENT MODAL ── */}
      {showPayModal && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">💳 Record Payment</div>
              <button className="modal-close" onClick={() => setShowPayModal(false)}>✕</button>
            </div>
            <div style={{ padding: '8px 0 16px', color: 'var(--text3)', fontSize: 13 }}>
              Student: <strong style={{ color: 'var(--text)' }}>{selectedStudent.student?.name}</strong> · Room {selectedStudent.roomNumber || 'TBD'}
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-select" value={payForm.type} onChange={e => setPayForm(p => ({ ...p, type: e.target.value }))}>
                  <option value="monthly">Monthly Fee</option>
                  <option value="security_deposit">Security Deposit</option>
                  <option value="fine">Fine</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input type="number" className="form-input" value={payForm.amount} onChange={e => setPayForm(p => ({ ...p, amount: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Month</label>
                <select className="form-select" value={payForm.month} onChange={e => setPayForm(p => ({ ...p, month: e.target.value }))}>
                  {MONTHS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Year</label>
                <input type="number" className="form-input" value={payForm.year} onChange={e => setPayForm(p => ({ ...p, year: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Method</label>
                <select className="form-select" value={payForm.paymentMethod} onChange={e => setPayForm(p => ({ ...p, paymentMethod: e.target.value }))}>
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="online">Online</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Transaction ID</label>
                <input className="form-input" value={payForm.transactionId} onChange={e => setPayForm(p => ({ ...p, transactionId: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" rows={2} value={payForm.notes} onChange={e => setPayForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowPayModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={recordPayment} disabled={saving || !payForm.amount}>
                {saving ? 'Recording...' : '💾 Record & Email Receipt'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── ROOM ASSIGN MODAL ── */}
      {showRoomModal && (
        <div className="modal-overlay" onClick={() => setShowRoomModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">🏠 Assign Room</div>
              <button className="modal-close" onClick={() => setShowRoomModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Room Number</label>
              <input className="form-input" placeholder="e.g. 101, A-204" value={roomForm.roomNumber} onChange={e => setRoomForm(p => ({ ...p, roomNumber: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowRoomModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={assignRoom} disabled={saving || !roomForm.roomNumber}>
                {saving ? 'Assigning...' : 'Assign & Notify Student'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── EDIT HOSTEL MODAL ── */}
      {showEditHostelModal && (
        <div className="modal-overlay" onClick={() => setShowEditHostelModal(false)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">✏️ Edit Hostel Details</div>
              <button className="modal-close" onClick={() => setShowEditHostelModal(false)}>✕</button>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Total Rooms</label>
                <input type="number" className="form-input" value={editHostelForm.totalRooms} onChange={e => setEditHostelForm(p => ({ ...p, totalRooms: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Total Capacity</label>
                <input type="number" className="form-input" value={editHostelForm.totalCapacity} onChange={e => setEditHostelForm(p => ({ ...p, totalCapacity: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Contact Phone</label>
              <input className="form-input" value={editHostelForm.contactPhone} onChange={e => setEditHostelForm(p => ({ ...p, contactPhone: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" rows={2} value={editHostelForm.description} onChange={e => setEditHostelForm(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Rules (one per line)</label>
              <textarea className="form-textarea" rows={4} placeholder="No smoking&#10;Lights out by 11 PM&#10;Visitors not allowed after 8 PM" value={editHostelForm.rules} onChange={e => setEditHostelForm(p => ({ ...p, rules: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowEditHostelModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={updateHostel} disabled={saving}>
                {saving ? 'Saving...' : '💾 Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── COMPLAINT MODAL ── */}
      {showComplaintModal && selectedComplaint && (
        <div className="modal-overlay" onClick={() => setShowComplaintModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">🔧 Update Complaint</div>
              <button className="modal-close" onClick={() => setShowComplaintModal(false)}>✕</button>
            </div>
            <div style={{ padding: '8px 0 16px' }}>
              <div style={{ fontWeight: 700 }}>{selectedComplaint.title}</div>
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>{selectedComplaint.description}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Update Status</label>
              <select className="form-select" value={complaintStatus} onChange={e => setComplaintStatus(e.target.value)}>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Note to Student</label>
              <textarea className="form-textarea" rows={3} placeholder="Describe what action was taken..." value={complaintNote} onChange={e => setComplaintNote(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowComplaintModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={updateComplaint} disabled={saving}>
                {saving ? 'Updating...' : '✅ Update & Notify Student'}
              </button>
            </div>
          </div>
        </div>

        
      )}

      {/* ── ROOM DETAIL MODAL ── */}
{showRoomDetailModal && selectedRoom && (
  <div className="modal-overlay" onClick={() => setShowRoomDetailModal(false)}>
    <div className="modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
      <div className="modal-header">
        <div className="modal-title">🏠 Room {selectedRoom.number}</div>
        <button className="modal-close" onClick={() => setShowRoomDetailModal(false)}>✕</button>
      </div>

      {selectedRoom.occupants.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 0' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🪟</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Room is Empty</div>
          <p style={{ color: 'var(--text3)', fontSize: 13 }}>No students are assigned to this room</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, padding: '10px 14px', background: 'var(--glass)', borderRadius: 10 }}>
            <span style={{ fontSize: 13, color: 'var(--text3)' }}>Occupants</span>
            <span style={{ fontSize: 13, fontWeight: 700 }}>{selectedRoom.occupants.length}</span>
          </div>

          {selectedRoom.occupants.map((occ, i) => (
            <div key={i} style={{ background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px', marginBottom: 10 }}>
              <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, color: '#fff', fontSize: 20, overflow: 'hidden', flexShrink: 0 }}>
                  {occ.student?.avatar ? <img src={occ.student.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : occ.student?.name?.charAt(0)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{occ.student?.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3 }}>
                    {occ.student?.rollNumber} · Y{occ.student?.year}{occ.student?.section}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    {occ.student?.email && (
                      <a href={`mailto:${occ.student.email}`} style={{ fontSize: 12, color: 'var(--blue)', textDecoration: 'none' }}>
                        ✉️ {occ.student.email}
                      </a>
                    )}
                    {occ.student?.phone && (
                      <a href={`tel:${occ.student.phone}`} style={{ fontSize: 12, color: 'var(--green)', textDecoration: 'none' }}>
                        📞 {occ.student.phone}
                      </a>
                    )}
                  </div>
                  {occ.student?.department && (
                    <div style={{ marginTop: 6 }}>
                      <span className="badge badge-purple">{occ.student.department}</span>
                    </div>
                  )}
                  {occ.approvedDate && (
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>
                      Moved in: {new Date(occ.approvedDate).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </>
      )}

      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
        <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowRoomDetailModal(false)}>Close</button>
        <button className="btn btn-primary btn-sm" onClick={() => {
          setShowRoomDetailModal(false);
          // Find the application for reassignment
          const firstOcc = selectedRoom.occupants[0];
          if (firstOcc) { setRoomForm({ applicationId: firstOcc.appId, roomNumber: selectedRoom.number }); setShowRoomModal(true); }
        }}>
          ✏️ Edit Assignment
        </button>
      </div>
    </div>
  </div>
)}
    </div>
    

    
  );



}

