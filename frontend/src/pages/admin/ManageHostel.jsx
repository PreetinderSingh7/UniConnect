import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import '../../styles/hostel.css';

const FACILITIES = ['WiFi', 'AC', 'Gym', 'Laundry', 'Mess', 'CCTV', 'Hot Water', 'Study Room', 'Common Room', 'Medical', 'Parking', 'Water Purifier'];

const emptyHostel = { name: '', type: 'boys', address: '', totalRooms: '', totalCapacity: '', monthlyFee: '', securityDeposit: '', facilities: [], description: '', contactPhone: '', rules: [] };
const emptyWarden = { name: '', email: '', password: '', phone: '', department: '' };

export default function ManageHostel() {
  const [tab, setTab] = useState('hostels');
  const [hostels, setHostels] = useState([]);
  const [wardens, setWardens] = useState([]);
  const [applications, setApplications] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showHostelModal, setShowHostelModal] = useState(false);
  const [showWardenModal, setShowWardenModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedHostel, setSelectedHostel] = useState(null);
  const [selectedApp, setSelectedApp] = useState(null);
  const [hostelForm, setHostelForm] = useState(emptyHostel);
  const [wardenForm, setWardenForm] = useState(emptyWarden);
  const [assignWardenId, setAssignWardenId] = useState('');
  const [saving, setSaving] = useState(false);
  const [appFilter, setAppFilter] = useState('all');
  const [payForm, setPayForm] = useState({ studentId: '', hostelId: '', hostelApplicationId: '', type: 'monthly', amount: '', month: '', year: new Date().getFullYear(), paymentMethod: 'cash', transactionId: '', notes: '' });
  const { user } = useAuth();

  useEffect(() => { fetchAll(); }, [tab]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [hRes, wRes, aRes, pRes] = await Promise.all([
        api.get('/hostel/admin/hostels'),
        api.get('/hostel/admin/wardens'),
        api.get('/hostel/admin/applications'),
        api.get('/hostel/admin/payments'),
      ]);
      setHostels(hRes.data);
      setWardens(wRes.data);
      setApplications(aRes.data);
      setPayments(pRes.data);
    } catch (e) { toast.error('Failed to load hostel data'); }
    finally { setLoading(false); }
  };

  const saveHostel = async () => {
    setSaving(true);
    try {
      if (selectedHostel) {
        await api.put(`/hostel/admin/hostels/${selectedHostel._id}`, hostelForm);
        toast.success('Hostel updated!');
      } else {
        await api.post('/hostel/admin/hostels', hostelForm);
        toast.success('Hostel created!');
      }
      setShowHostelModal(false);
      setSelectedHostel(null);
      setHostelForm(emptyHostel);
      fetchAll();
    } catch (e) { toast.error(e.response?.data?.message || 'Error saving hostel'); }
    finally { setSaving(false); }
  };

  const deleteHostel = async (id) => {
    if (!confirm('Delete this hostel? This cannot be undone.')) return;
    try {
      await api.delete(`/hostel/admin/hostels/${id}`);
      toast.success('Hostel deleted');
      fetchAll();
    } catch (e) { toast.error('Failed to delete'); }
  };

  const saveWarden = async () => {
    setSaving(true);
    try {
      await api.post('/hostel/admin/wardens', wardenForm);
      toast.success('Warden created! Login details sent to email.');
      setShowWardenModal(false);
      setWardenForm(emptyWarden);
      fetchAll();
    } catch (e) { toast.error(e.response?.data?.message || 'Error creating warden'); }
    finally { setSaving(false); }
  };

  const deleteWarden = async (id) => {
    if (!confirm('Remove this warden?')) return;
    try {
      await api.delete(`/hostel/admin/wardens/${id}`);
      toast.success('Warden removed');
      fetchAll();
    } catch (e) { toast.error('Failed'); }
  };

  const assignWarden = async () => {
    if (!selectedHostel) return;
    setSaving(true);
    try {
      await api.put(`/hostel/admin/hostels/${selectedHostel._id}/assign-warden`, { wardenId: assignWardenId });
      toast.success('Warden assigned!');
      setShowAssignModal(false);
      fetchAll();
    } catch (e) { toast.error('Failed to assign'); }
    finally { setSaving(false); }
  };

  const handleApproveApp = async (appId, roomNumber) => {
    try {
      await api.put(`/hostel/applications/${appId}/approve`, { roomNumber, remarks: 'Approved by admin' });
      toast.success('Application approved! Student notified.');
      fetchAll();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleRejectApp = async (appId) => {
    const reason = prompt('Rejection reason:');
    if (!reason) return;
    try {
      await api.put(`/hostel/applications/${appId}/reject`, { rejectionReason: reason });
      toast.success('Application rejected');
      fetchAll();
    } catch (e) { toast.error('Failed'); }
  };

  const savePayment = async () => {
    setSaving(true);
    try {
      await api.post('/hostel/payments', payForm);
      toast.success('Payment recorded! Receipt sent to student.');
      setShowPaymentModal(false);
      setPayForm({ studentId: '', hostelId: '', hostelApplicationId: '', type: 'monthly', amount: '', month: '', year: new Date().getFullYear(), paymentMethod: 'cash', transactionId: '', notes: '' });
      fetchAll();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const toggleFacility = (f) => {
    setHostelForm(prev => ({
      ...prev,
      facilities: prev.facilities.includes(f) ? prev.facilities.filter(x => x !== f) : [...prev.facilities, f]
    }));
  };

  const filteredApps = appFilter === 'all' ? applications : applications.filter(a => a.status === appFilter);

  const statusColor = { pending: 'yellow', approved: 'green', rejected: 'red', checkedout: 'blue' };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar title="Hostel Management" onMenuClick={() => setMobileOpen(true)} />
        <div className="page-body">

          {/* Header */}
          <div className="dash-header">
            <div className="dash-greeting">Admin Panel</div>
            <div className="dash-name">🏠 Hostel Management</div>
            <div className="dash-meta">Manage hostels, wardens, applications and payments</div>
          </div>

          {/* Tabs */}
          <div className="warden-tabs" style={{ marginBottom: 28 }}>
            {[['hostels', '🏠 Hostels'], ['wardens', '👮 Wardens'], ['applications', '📋 Applications'], ['payments', '💳 Payments']].map(([key, label]) => (
              <button key={key} className={`warden-tab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
            ))}
          </div>

          {loading ? (
            <div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading...</p></div>
          ) : (
            <>
              {/* ── HOSTELS TAB ── */}
              {tab === 'hostels' && (
                <>
                  <div className="section-header">
                    <div>
                      <div className="section-title">Hostels ({hostels.length})</div>
                      <div className="section-subtitle">Manage hostel buildings and details</div>
                    </div>
                    <button className="btn btn-primary" onClick={() => { setSelectedHostel(null); setHostelForm(emptyHostel); setShowHostelModal(true); }}>
                      + Add Hostel
                    </button>
                  </div>

                  {hostels.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">🏠</div><h3>No Hostels Yet</h3><p>Add your first hostel to get started</p></div>
                  ) : (
                    <div className="hostel-grid">
                      {hostels.map(h => (
                        <div key={h._id} className="hostel-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <span className={`hostel-type-badge hostel-type-${h.type}`}>
                              {h.type === 'boys' ? '👦' : h.type === 'girls' ? '👧' : '👥'} {h.type}
                            </span>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button className="btn btn-secondary btn-sm" onClick={() => {
                                setSelectedHostel(h);
                                setShowAssignModal(true);
                                setAssignWardenId(h.warden?._id || '');
                              }}>👮 Warden</button>
                              <button className="btn btn-secondary btn-sm" onClick={() => {
                                setSelectedHostel(h);
                                setHostelForm({ ...h, facilities: h.facilities || [] });
                                setShowHostelModal(true);
                              }}>✏️</button>
                              <button className="btn btn-danger btn-sm" onClick={() => deleteHostel(h._id)}>🗑️</button>
                            </div>
                          </div>

                          <div className="hostel-name">{h.name}</div>
                          {h.address && <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 8 }}>📍 {h.address}</div>}

                          <div className="hostel-stats-row">
                            <div className="hostel-stat-item">
                              <span className="hostel-stat-val">{h.totalRooms}</span>
                              <span className="hostel-stat-lab">Rooms</span>
                            </div>
                            <div className="hostel-stat-item">
                              <span className="hostel-stat-val">{h.totalCapacity}</span>
                              <span className="hostel-stat-lab">Capacity</span>
                            </div>
                            <div className="hostel-stat-item">
                              <span className="hostel-stat-val" style={{ color: 'var(--green)' }}>₹{h.monthlyFee?.toLocaleString()}</span>
                              <span className="hostel-stat-lab">Monthly</span>
                            </div>
                          </div>

                          <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 10 }}>
                            <strong style={{ color: 'var(--text2)' }}>Warden:</strong> {h.warden ? h.warden.name : <span style={{ color: 'var(--red)' }}>Not assigned</span>}
                          </div>

                          {h.facilities?.length > 0 && (
                            <div className="facilities-list">
                              {h.facilities.slice(0, 5).map(f => <span key={f} className="facility-tag">✓ {f}</span>)}
                              {h.facilities.length > 5 && <span className="facility-tag">+{h.facilities.length - 5} more</span>}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ── WARDENS TAB ── */}
              {tab === 'wardens' && (
                <>
                  <div className="section-header">
                    <div>
                      <div className="section-title">Wardens ({wardens.length})</div>
                      <div className="section-subtitle">Manage hostel wardens</div>
                    </div>
                    <button className="btn btn-primary" onClick={() => { setWardenForm(emptyWarden); setShowWardenModal(true); }}>
                      + Add Warden
                    </button>
                  </div>

                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr><th>Warden</th><th>Email</th><th>Phone</th><th>Assigned Hostel</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        {wardens.length === 0 ? (
                          <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text3)' }}>No wardens added yet</td></tr>
                        ) : wardens.map(w => (
                          <tr key={w._id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff' }}>
                                  {w.name.charAt(0)}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 600, color: 'var(--text)' }}>{w.name}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{w.department}</div>
                                </div>
                              </div>
                            </td>
                            <td>{w.email}</td>
                            <td>{w.phone || '—'}</td>
                            <td>{w.assignedHostel ? <span className="badge badge-green">{w.assignedHostel.name}</span> : <span className="badge badge-red">Unassigned</span>}</td>
                            <td>
                              <button className="btn btn-danger btn-sm" onClick={() => deleteWarden(w._id)}>Remove</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* ── APPLICATIONS TAB ── */}
              {tab === 'applications' && (
                <>
                  <div className="section-header">
                    <div>
                      <div className="section-title">Hostel Applications ({filteredApps.length})</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {['all', 'pending', 'approved', 'rejected', 'checkedout'].map(f => (
                        <button key={f} className={`btn btn-sm ${appFilter === f ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setAppFilter(f)}>
                          {f.charAt(0).toUpperCase() + f.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr><th>Student</th><th>Hostel</th><th>Room Pref</th><th>Applied</th><th>Status</th><th>Actions</th></tr>
                      </thead>
                      <tbody>
                        {filteredApps.length === 0 ? (
                          <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text3)' }}>No applications</td></tr>
                        ) : filteredApps.map(app => (
                          <tr key={app._id}>
                            <td>
                              <div style={{ fontWeight: 600, color: 'var(--text)' }}>{app.student?.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--text3)' }}>{app.student?.rollNumber} · Y{app.student?.year}{app.student?.section}</div>
                            </td>
                            <td>{app.hostel?.name}</td>
                            <td><span className="badge badge-blue">{app.roomPreference}</span></td>
                            <td style={{ fontSize: 12, color: 'var(--text3)' }}>{new Date(app.appliedDate).toLocaleDateString()}</td>
                            <td><span className={`badge badge-${statusColor[app.status] || 'blue'}`}>{app.status}</span></td>
                            <td>
                              {app.status === 'pending' && (
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button className="btn btn-success btn-sm" onClick={() => {
                                    const room = prompt('Assign room number (optional):');
                                    handleApproveApp(app._id, room);
                                  }}>✓ Approve</button>
                                  <button className="btn btn-danger btn-sm" onClick={() => handleRejectApp(app._id)}>✗ Reject</button>
                                </div>
                              )}
                              {app.status === 'approved' && (
                                <button className="btn btn-secondary btn-sm" onClick={async () => {
                                  if (confirm('Checkout this student from hostel?')) {
                                    await api.put(`/hostel/applications/${app._id}/checkout`, { checkoutReason: 'Admin checkout' });
                                    toast.success('Student checked out');
                                    fetchAll();
                                  }
                                }}>Checkout</button>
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
                    <div>
                      <div className="section-title">Payments ({payments.length})</div>
                    </div>
                    <button className="btn btn-primary" onClick={() => setShowPaymentModal(true)}>+ Record Payment</button>
                  </div>

                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr><th>Receipt</th><th>Student</th><th>Hostel</th><th>Type</th><th>Amount</th><th>Period</th><th>Method</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        {payments.length === 0 ? (
                          <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text3)' }}>No payments recorded</td></tr>
                        ) : payments.map(p => (
                          <tr key={p._id}>
                            <td><span style={{ fontFamily: 'monospace', color: 'var(--blue)', fontSize: 12 }}>{p.receiptNumber}</span></td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{p.student?.name}</div>
                              <div style={{ fontSize: 11, color: 'var(--text3)' }}>{p.student?.rollNumber}</div>
                            </td>
                            <td>{p.hostel?.name}</td>
                            <td><span className="badge badge-blue">{p.type}</span></td>
                            <td style={{ fontWeight: 800, color: 'var(--green)' }}>₹{p.amount?.toLocaleString()}</td>
                            <td style={{ fontSize: 12 }}>{p.month} {p.year}</td>
                            <td>{p.paymentMethod}</td>
                            <td><span className={`badge badge-${p.status === 'paid' ? 'green' : p.status === 'overdue' ? 'red' : 'yellow'}`}>{p.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── HOSTEL MODAL ── */}
      {showHostelModal && (
        <div className="modal-overlay" onClick={() => setShowHostelModal(false)}>
          <div className="modal" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{selectedHostel ? '✏️ Edit Hostel' : '🏠 Add New Hostel'}</div>
              <button className="modal-close" onClick={() => setShowHostelModal(false)}>✕</button>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Hostel Name *</label>
                <input className="form-input" placeholder="e.g., Boys Hostel A" value={hostelForm.name} onChange={e => setHostelForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Type *</label>
                <select className="form-select" value={hostelForm.type} onChange={e => setHostelForm(p => ({ ...p, type: e.target.value }))}>
                  <option value="boys">Boys</option>
                  <option value="girls">Girls</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Address</label>
              <input className="form-input" placeholder="Hostel address" value={hostelForm.address} onChange={e => setHostelForm(p => ({ ...p, address: e.target.value }))} />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Total Rooms</label>
                <input type="number" className="form-input" value={hostelForm.totalRooms} onChange={e => setHostelForm(p => ({ ...p, totalRooms: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Total Capacity</label>
                <input type="number" className="form-input" value={hostelForm.totalCapacity} onChange={e => setHostelForm(p => ({ ...p, totalCapacity: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Fee (₹)</label>
                <input type="number" className="form-input" value={hostelForm.monthlyFee} onChange={e => setHostelForm(p => ({ ...p, monthlyFee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Security Deposit (₹)</label>
                <input type="number" className="form-input" value={hostelForm.securityDeposit} onChange={e => setHostelForm(p => ({ ...p, securityDeposit: e.target.value }))} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Contact Phone</label>
              <input className="form-input" value={hostelForm.contactPhone} onChange={e => setHostelForm(p => ({ ...p, contactPhone: e.target.value }))} />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" rows={2} value={hostelForm.description} onChange={e => setHostelForm(p => ({ ...p, description: e.target.value }))} />
            </div>

            <div className="form-group">
              <label className="form-label">Facilities</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {FACILITIES.map(f => (
                  <button key={f} type="button"
                    className={`btn btn-sm ${hostelForm.facilities?.includes(f) ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => toggleFacility(f)}>
                    {hostelForm.facilities?.includes(f) ? '✓ ' : ''}{f}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowHostelModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={saveHostel} disabled={saving || !hostelForm.name}>
                {saving ? 'Saving...' : selectedHostel ? 'Update Hostel' : 'Create Hostel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── WARDEN MODAL ── */}
      {showWardenModal && (
        <div className="modal-overlay" onClick={() => setShowWardenModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">👮 Add Warden</div>
              <button className="modal-close" onClick={() => setShowWardenModal(false)}>✕</button>
            </div>
            {['name', 'email', 'password', 'phone', 'department'].map(f => (
              <div className="form-group" key={f}>
                <label className="form-label">{f.charAt(0).toUpperCase() + f.slice(1)} {f !== 'phone' && f !== 'department' ? '*' : ''}</label>
                <input className="form-input" type={f === 'password' ? 'password' : f === 'email' ? 'email' : 'text'}
                  placeholder={f === 'password' ? 'Temporary password' : ''}
                  value={wardenForm[f]} onChange={e => setWardenForm(p => ({ ...p, [f]: e.target.value }))} />
              </div>
            ))}
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowWardenModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={saveWarden} disabled={saving || !wardenForm.name || !wardenForm.email || !wardenForm.password}>
                {saving ? 'Creating...' : 'Create Warden'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── ASSIGN WARDEN MODAL ── */}
      {showAssignModal && selectedHostel && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">👮 Assign Warden to {selectedHostel.name}</div>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Select Warden</label>
              <select className="form-select" value={assignWardenId} onChange={e => setAssignWardenId(e.target.value)}>
                <option value="">— No Warden —</option>
                {wardens.map(w => <option key={w._id} value={w._id}>{w.name} ({w.email})</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={assignWarden} disabled={saving}>
                {saving ? 'Assigning...' : 'Assign Warden'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── PAYMENT MODAL ── */}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">💳 Record Payment</div>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>✕</button>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Hostel *</label>
                <select className="form-select" value={payForm.hostelId} onChange={e => setPayForm(p => ({ ...p, hostelId: e.target.value }))}>
                  <option value="">Select hostel</option>
                  {hostels.map(h => <option key={h._id} value={h._id}>{h.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Type *</label>
                <select className="form-select" value={payForm.type} onChange={e => setPayForm(p => ({ ...p, type: e.target.value }))}>
                  <option value="monthly">Monthly Fee</option>
                  <option value="security_deposit">Security Deposit</option>
                  <option value="fine">Fine</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount (₹) *</label>
                <input type="number" className="form-input" value={payForm.amount} onChange={e => setPayForm(p => ({ ...p, amount: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Month</label>
                <input className="form-input" placeholder="e.g., January" value={payForm.month} onChange={e => setPayForm(p => ({ ...p, month: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Year</label>
                <input type="number" className="form-input" value={payForm.year} onChange={e => setPayForm(p => ({ ...p, year: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select className="form-select" value={payForm.paymentMethod} onChange={e => setPayForm(p => ({ ...p, paymentMethod: e.target.value }))}>
                  <option value="cash">Cash</option>
                  <option value="online">Online</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi">UPI</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Student ID *</label>
              <input className="form-input" placeholder="Student MongoDB ID" value={payForm.studentId} onChange={e => setPayForm(p => ({ ...p, studentId: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Transaction ID (optional)</label>
              <input className="form-input" value={payForm.transactionId} onChange={e => setPayForm(p => ({ ...p, transactionId: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" rows={2} value={payForm.notes} onChange={e => setPayForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowPaymentModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={savePayment} disabled={saving || !payForm.hostelId || !payForm.amount || !payForm.studentId}>
                {saving ? 'Recording...' : 'Record & Send Receipt'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}