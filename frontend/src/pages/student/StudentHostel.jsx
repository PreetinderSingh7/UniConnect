import { useState, useEffect, useRef } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import '../../styles/hostel.css';

const DOC_TYPES = [
  { value: 'id_proof', label: '🪪 ID Proof' },
  { value: 'address_proof', label: '🏠 Address Proof' },
  { value: 'photo', label: '📷 Passport Photo' },
  { value: 'medical_certificate', label: '🏥 Medical Certificate' },
  { value: 'parent_consent', label: '✍️ Parent Consent' },
  { value: 'fee_receipt', label: '🧾 Fee Receipt' },
  { value: 'other', label: '📎 Other' },
];

const COMPLAINT_CATS = [
  { value: 'maintenance', label: '🔧 Maintenance' },
  { value: 'cleanliness', label: '🧹 Cleanliness' },
  { value: 'electrical', label: '⚡ Electrical' },
  { value: 'plumbing', label: '🚿 Plumbing' },
  { value: 'internet', label: '📶 Internet' },
  { value: 'security', label: '🔒 Security' },
  { value: 'noise', label: '🔊 Noise' },
  { value: 'food', label: '🍽️ Food' },
  { value: 'other', label: '📋 Other' },
];

export default function StudentHostel() {
  const [tab, setTab] = useState('home');
  const [hostels, setHostels] = useState([]);
  const [myApplication, setMyApplication] = useState(null);
  const [myGatePasses, setMyGatePasses] = useState([]);
  const [myPayments, setMyPayments] = useState([]);
  const [myDocs, setMyDocs] = useState([]);
  const [myComplaints, setMyComplaints] = useState([]);
  const [feeSummary, setFeeSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showGPModal, setShowGPModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  const [selectedHostel, setSelectedHostel] = useState(null);
  const [applying, setApplying] = useState(false);
  const [saving, setSaving] = useState(false);

  const fileRef = useRef(null);
  const { user } = useAuth();

  const [applyForm, setApplyForm] = useState({ hostelId: '', roomPreference: 'quad', emergencyContact: '', emergencyPhone: '', medicalInfo: '' });
  const [gpForm, setGpForm] = useState({ reason: '', destination: '', type: 'day', outDate: '', outTime: '', returnDate: '', returnTime: '', contactDuringLeave: '', parentConsent: false });
  const [payForm, setPayForm] = useState({ type: 'monthly', amount: '', month: new Date().toLocaleString('default', { month: 'long' }), year: new Date().getFullYear(), paymentMethod: 'upi', transactionId: '', notes: '' });
  const [docForm, setDocForm] = useState({ type: 'id_proof', name: '', fileData: '', fileType: '', fileSize: 0 });
  const [complaintForm, setComplaintForm] = useState({ category: 'maintenance', title: '', description: '', priority: 'medium' });
  const [checkoutReason, setCheckoutReason] = useState('');

  const isApproved = myApplication?.status === 'approved';
  const hasPending = myApplication && ['pending', 'approved'].includes(myApplication.status);

  useEffect(() => { fetchBase(); }, []);

  useEffect(() => {
    if (tab === 'gatepass') fetchGatePasses();
    else if (tab === 'payments') fetchPayments();
    else if (tab === 'documents') fetchDocuments();
    else if (tab === 'complaints') fetchComplaints();
    else if (tab === 'fees') fetchFees();
  }, [tab]);

  const fetchBase = async () => {
    setLoading(true);
    try {
      const [hRes, appRes] = await Promise.all([
        api.get('/hostel/available'),
        api.get('/hostel/my-application'),
      ]);
      setHostels(hRes.data);
      setMyApplication(appRes.data);
    } catch { toast.error('Failed to load hostel data'); }
    finally { setLoading(false); }
  };

  const fetchGatePasses = async () => {
    try { const { data } = await api.get('/gatepass/my'); setMyGatePasses(data); } catch {}
  };
  const fetchPayments = async () => {
    try { const { data } = await api.get('/hostel/my-payments'); setMyPayments(data); } catch {}
  };
  const fetchDocuments = async () => {
    try { const { data } = await api.get('/hostel/my-documents'); setMyDocs(data); } catch {}
  };
  const fetchComplaints = async () => {
    try { const { data } = await api.get('/hostel/my-complaints'); setMyComplaints(data); } catch {}
  };
  const fetchFees = async () => {
    try { const { data } = await api.get('/hostel/academic-fees'); setFeeSummary(data); } catch {}
  };

  const submitApplication = async () => {
    setApplying(true);
    try {
      await api.post('/hostel/apply', applyForm);
      toast.success('Application submitted! Warden will review it shortly.');
      setShowApplyModal(false);
      fetchBase();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setApplying(false); }
  };

  const submitGatePass = async () => {
    setSaving(true);
    try {
      await api.post('/gatepass', gpForm);
      toast.success('Gate pass requested! You\'ll get an email when approved.');
      setShowGPModal(false);
      setGpForm({ reason: '', destination: '', type: 'day', outDate: '', outTime: '', returnDate: '', returnTime: '', contactDuringLeave: '', parentConsent: false });
      fetchGatePasses();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const submitPayment = async () => {
    setSaving(true);
    try {
      await api.post('/hostel/my-payments', payForm);
      toast.success('Payment submitted for verification!');
      setShowPayModal(false);
      fetchPayments();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const uploadDoc = async () => {
    if (!docForm.fileData) { toast.error('Please select a file'); return; }
    setSaving(true);
    try {
      await api.post('/hostel/my-documents', docForm);
      toast.success('Document uploaded successfully!');
      setShowDocModal(false);
      setDocForm({ type: 'id_proof', name: '', fileData: '', fileType: '', fileSize: 0 });
      fetchDocuments();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const submitComplaint = async () => {
    setSaving(true);
    try {
      await api.post('/hostel/my-complaints', complaintForm);
      toast.success('Complaint submitted! Warden notified.');
      setShowComplaintModal(false);
      setComplaintForm({ category: 'maintenance', title: '', description: '', priority: 'medium' });
      fetchComplaints();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const requestCheckout = async () => {
    setSaving(true);
    try {
      await api.post('/hostel/request-checkout', { reason: checkoutReason });
      toast.success('Checkout request submitted! Warden will process it.');
      setShowCheckoutModal(false);
      fetchBase();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('File must be under 5MB'); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setDocForm(p => ({ ...p, fileData: ev.target.result, fileType: file.type, fileSize: file.size, name: p.name || file.name }));
    };
    reader.readAsDataURL(file);
  };

  const gpStatusColor = { pending: 'yellow', approved: 'green', rejected: 'red', used: 'blue', expired: 'purple' };
  const gpTypeIcon = { day: '🌅', overnight: '🌙', weekend: '📅', emergency: '🚨' };

  const TABS = [
    ['home', '🏠', 'Hostel'],
    ...(hasPending ? [
      ['gatepass', '🎫', 'Gate Pass'],
      ['payments', '💳', 'Payments'],
      ['fees', '🏦', 'Fees'],
      ['documents', '📄', 'Documents'],
      ...(isApproved ? [['complaints', '🔧', 'Complaints']] : []),
    ] : []),
  ];

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar title="Hostel" onMenuClick={() => setMobileOpen(true)} />
        <div className="page-body">

          <div className="dash-header">
            <div className="dash-greeting">Student Portal</div>
            <div className="dash-name">🏠 Hostel Hub</div>
            <div className="dash-meta">Your complete hostel management portal</div>
          </div>

          {/* Status Banner */}
          {myApplication && (
            <div className={`alert-banner ${myApplication.status === 'approved' ? 'low' : myApplication.status === 'rejected' ? 'high' : 'medium'}`} style={{ marginBottom: 20 }}>
              <span style={{ fontSize: 24 }}>
                {myApplication.status === 'approved' ? '✅' : myApplication.status === 'rejected' ? '❌' : myApplication.status === 'checkedout' ? '🚪' : '⏳'}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 15 }}>
                  {myApplication.status === 'approved' ? `Living in ${myApplication.hostel?.name}` :
                   myApplication.status === 'pending' ? 'Application Under Review' :
                   myApplication.status === 'checkedout' ? 'Checked Out' : 'Application Rejected'}
                </div>
                <div style={{ fontSize: 12, opacity: 0.8, marginTop: 2 }}>
                  {myApplication.status === 'approved' && myApplication.roomNumber && `Room ${myApplication.roomNumber} · `}
                  {myApplication.hostel?.name}
                </div>
              </div>
              {isApproved && (
                <button className="btn btn-danger btn-sm" onClick={() => setShowCheckoutModal(true)}>🚪 Request Checkout</button>
              )}
            </div>
          )}

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 4, overflowX: 'auto', marginBottom: 24, paddingBottom: 4 }}>
            {TABS.map(([key, icon, label]) => (
              <button key={key} onClick={() => setTab(key)}
                className={`btn btn-sm ${tab === key ? 'btn-primary' : 'btn-secondary'}`}
                style={{ whiteSpace: 'nowrap' }}>
                {icon} {label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading...</p></div>
          ) : (
            <>
              {/* ── HOME TAB ── */}
              {tab === 'home' && (
                <>
                  {/* Quick Actions for approved residents */}
                  {isApproved && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
                      {[
                        { icon: '🎫', label: 'Request Gate Pass', action: () => { setTab('gatepass'); setShowGPModal(true); } },
                        { icon: '💳', label: 'Submit Payment', action: () => { setTab('payments'); setShowPayModal(true); } },
                        { icon: '📄', label: 'Upload Document', action: () => { setTab('documents'); setShowDocModal(true); } },
                        { icon: '🔧', label: 'File Complaint', action: () => { setTab('complaints'); setShowComplaintModal(true); } },
                        { icon: '🏦', label: 'View Fees', action: () => setTab('fees') },
                        { icon: '🚪', label: 'Request Checkout', action: () => setShowCheckoutModal(true) },
                      ].map(({ icon, label, action }) => (
                        <button key={label} onClick={action}
                          style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius2)', padding: '18px 14px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s', fontFamily: 'Inter' }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--blue)'; e.currentTarget.style.transform = 'translateY(-3px)'; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
                          <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)' }}>{label}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Room info for approved */}
                  {isApproved && myApplication?.roomNumber && (
                    <div className="card" style={{ marginBottom: 20, background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(6,182,212,0.05))', borderColor: 'rgba(59,130,246,0.2)' }}>
                      <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                        <div style={{ width: 64, height: 64, borderRadius: 16, background: 'rgba(59,130,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28 }}>🛏️</div>
                        <div>
                          <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 4 }}>Your Room</div>
                          <div style={{ fontFamily: 'Space Grotesk', fontSize: 36, fontWeight: 900, color: 'var(--blue)' }}>{myApplication.roomNumber}</div>
                          <div style={{ fontSize: 13, color: 'var(--text3)' }}>{myApplication.hostel?.name}</div>
                        </div>
                        {myApplication.hostel?.rules?.length > 0 && (
                          <div style={{ flex: 1, borderLeft: '1px solid var(--border)', paddingLeft: 20 }}>
                            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3)', marginBottom: 8 }}>HOSTEL RULES</div>
                            {myApplication.hostel.rules.slice(0, 3).map((r, i) => (
                              <div key={i} style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>• {r}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Hostel List */}
                  {hostels.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">🏠</div><h3>No Hostels Available</h3></div>
                  ) : (
                    <div className="hostel-grid">
                      {hostels.map(h => (
                        <div key={h._id} className="hostel-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <span className={`hostel-type-badge hostel-type-${h.type}`}>
                              {h.type === 'boys' ? '👦' : h.type === 'girls' ? '👧' : '👥'} {h.type}
                            </span>
                            {!hasPending && (
                              <button className="btn btn-primary btn-sm" onClick={() => { setApplyForm(p => ({ ...p, hostelId: h._id })); setSelectedHostel(h); setShowApplyModal(true); }}>
                                Apply
                              </button>
                            )}
                            {myApplication?.hostel?._id === h._id && (
                              <span className={`badge badge-${myApplication.status === 'approved' ? 'green' : 'yellow'}`}>
                                {myApplication.status === 'approved' ? '✓ Your Hostel' : 'Applied'}
                              </span>
                            )}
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

                          {h.warden && <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 10 }}>👮 Warden: <strong style={{ color: 'var(--text2)' }}>{h.warden.name}</strong>{h.warden.phone && ` · ${h.warden.phone}`}</div>}
                          {h.description && <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 12, lineHeight: 1.5 }}>{h.description}</div>}
                          {h.facilities?.length > 0 && (
                            <div className="facilities-list">{h.facilities.map(f => <span key={f} className="facility-tag">✓ {f}</span>)}</div>
                          )}
                          {h.rules?.length > 0 && (
                            <div style={{ marginTop: 12 }}>
                              <div style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 700, marginBottom: 6 }}>RULES</div>
                              {h.rules.slice(0, 3).map((r, i) => <div key={i} style={{ fontSize: 11, color: 'var(--text3)' }}>• {r}</div>)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ── GATE PASS TAB ── */}
              {tab === 'gatepass' && (
                <>
                  <div className="section-header">
                    <div>
                      <div className="section-title">Gate Passes ({myGatePasses.length})</div>
                      <div className="section-subtitle">Request and track leave permissions</div>
                    </div>
                    {isApproved && <button className="btn btn-primary" onClick={() => setShowGPModal(true)}>+ Request Gate Pass</button>}
                  </div>

                  {!isApproved ? (
                    <div className="empty-state"><div className="empty-state-icon">🎫</div><h3>Not a Resident</h3><p>Only approved hostel residents can request gate passes</p></div>
                  ) : myGatePasses.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">🎫</div><h3>No Gate Passes</h3><p>Request one when you need to go out</p></div>
                  ) : myGatePasses.map(gp => (
                    <div key={gp._id} className="gatepass-card">
                      <div className="gatepass-header">
                        <div>
                          <div className="gatepass-number">#{gp.passNumber}</div>
                          <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>{gpTypeIcon[gp.type]} {gp.type.charAt(0).toUpperCase() + gp.type.slice(1)} Pass</div>
                        </div>
                        <span className={`badge badge-${gpStatusColor[gp.status]}`}>{gp.status}</span>
                      </div>
                      <div className="gatepass-reason">📍 {gp.destination} — {gp.reason}</div>
                      <div className="gatepass-info-grid">
                        <div className="gatepass-info-item"><label>Out</label><span>{new Date(gp.outDate).toLocaleDateString()} at {gp.outTime}</span></div>
                        <div className="gatepass-info-item"><label>Return</label><span>{new Date(gp.returnDate).toLocaleDateString()} at {gp.returnTime}</span></div>
                      </div>
                      {gp.status === 'approved' && (
                        <div style={{ padding: '10px 14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8, fontSize: 13, color: 'var(--green)', marginTop: 10 }}>
                          ✅ Approved by {gp.approvedBy?.name}
                          {gp.remarks && ` · "${gp.remarks}"`}
                        </div>
                      )}
                      {gp.status === 'rejected' && (
                        <div style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, fontSize: 13, color: 'var(--red)', marginTop: 10 }}>
                          ❌ Rejected: {gp.rejectionReason}
                        </div>
                      )}
                      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 8 }}>Requested {new Date(gp.createdAt).toLocaleDateString()}</div>
                    </div>
                  ))}
                </>
              )}

              {/* ── PAYMENTS TAB ── */}
              {tab === 'payments' && (
                <>
                  <div className="section-header">
                    <div className="section-title">Payments</div>
                    {isApproved && <button className="btn btn-primary" onClick={() => setShowPayModal(true)}>+ Submit Payment</button>}
                  </div>
                  {myPayments.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">💳</div><h3>No Payments</h3><p>Your payment history appears here</p></div>
                  ) : myPayments.map(p => (
                    <div key={p._id} className="receipt-card">
                      <div className="receipt-header">
                        <div><div className="receipt-number">{p.receiptNumber}</div><div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3 }}>{p.hostel?.name}</div></div>
                        <div style={{ textAlign: 'right' }}>
                          <div className="receipt-amount">₹{p.amount?.toLocaleString()}</div>
                          <span className={`badge badge-${p.status === 'paid' ? 'green' : p.status === 'overdue' ? 'red' : 'yellow'}`}>{p.status}</span>
                        </div>
                      </div>
                      <div className="receipt-body">
                        <div className="receipt-row"><span className="label">Type</span><span className="value">{p.type}</span></div>
                        <div className="receipt-row"><span className="label">Period</span><span className="value">{p.month} {p.year}</span></div>
                        <div className="receipt-row"><span className="label">Method</span><span className="value">{p.paymentMethod}</span></div>
                        {p.transactionId && <div className="receipt-row"><span className="label">TxnID</span><span className="value" style={{ fontFamily: 'monospace', fontSize: 11 }}>{p.transactionId}</span></div>}
                        <div className="receipt-row"><span className="label">Date</span><span className="value">{new Date(p.paidAt || p.createdAt).toLocaleDateString()}</span></div>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {/* ── FEES TAB ── */}
              {tab === 'fees' && feeSummary && (
                <>
                  <div className="stats-grid" style={{ marginBottom: 24 }}>
                    {[
                      { icon: '✅', label: 'Total Paid', val: `₹${feeSummary.totalPaid?.toLocaleString() || 0}`, color: 'green' },
                      { icon: '⏳', label: 'Pending', val: `₹${feeSummary.totalPending?.toLocaleString() || 0}`, color: feeSummary.totalPending > 0 ? 'yellow' : 'green' },
                      { icon: '❌', label: 'Overdue', val: `₹${feeSummary.totalOverdue?.toLocaleString() || 0}`, color: feeSummary.totalOverdue > 0 ? 'red' : 'green' },
                    ].map(s => (
                      <div key={s.label} className="stat-card">
                        <div className={`stat-icon ${s.color}`}>{s.icon}</div>
                        <div><div className="stat-value" style={{ fontSize: 20 }}>{s.val}</div><div className="stat-label">{s.label}</div></div>
                      </div>
                    ))}
                  </div>
                  <div className="section-title" style={{ marginBottom: 16 }}>All Fee Records</div>
                  {feeSummary.payments?.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">🏦</div><p>No fee records</p></div>
                  ) : feeSummary.payments?.map(p => (
                    <div key={p._id} className="receipt-card" style={{ marginBottom: 10 }}>
                      <div className="receipt-header">
                        <div><div className="receipt-number">{p.receiptNumber || 'Pending'}</div><div style={{ fontSize: 12, color: 'var(--text3)' }}>{p.month} {p.year}</div></div>
                        <div style={{ textAlign: 'right' }}>
                          <div className="receipt-amount">₹{p.amount?.toLocaleString()}</div>
                          <span className={`badge badge-${p.status === 'paid' ? 'green' : p.status === 'overdue' ? 'red' : 'yellow'}`}>{p.status}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {/* ── DOCUMENTS TAB ── */}
              {tab === 'documents' && (
                <>
                  <div className="section-header">
                    <div><div className="section-title">Documents ({myDocs.length})</div><div className="section-subtitle">Upload required documents for hostel verification</div></div>
                    <button className="btn btn-primary" onClick={() => setShowDocModal(true)}>+ Upload Document</button>
                  </div>
                  {myDocs.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">📄</div><h3>No Documents Uploaded</h3><p>Upload required documents for hostel verification</p></div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
                      {myDocs.map(doc => (
                        <div key={doc._id} className="card" style={{ padding: 16 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                            <span className={`badge badge-${doc.status === 'verified' ? 'green' : doc.status === 'rejected' ? 'red' : 'yellow'}`}>{doc.status}</span>
                            <span className="badge badge-blue">{doc.type.replace('_', ' ')}</span>
                          </div>
                          <div style={{ fontWeight: 600, marginBottom: 4 }}>{doc.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 12 }}>{new Date(doc.createdAt).toLocaleDateString()}</div>
                          <a href={doc.fileData} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center' }}>👁️ View Document</a>
                          {doc.rejectionReason && <div style={{ marginTop: 8, fontSize: 12, color: 'var(--red)' }}>❌ {doc.rejectionReason}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* ── COMPLAINTS TAB ── */}
              {tab === 'complaints' && (
                <>
                  <div className="section-header">
                    <div><div className="section-title">Complaints ({myComplaints.length})</div></div>
                    {isApproved && <button className="btn btn-primary" onClick={() => setShowComplaintModal(true)}>+ File Complaint</button>}
                  </div>
                  {myComplaints.length === 0 ? (
                    <div className="empty-state"><div className="empty-state-icon">✅</div><h3>No Complaints</h3><p>File a complaint if something needs fixing in your room</p></div>
                  ) : myComplaints.map(c => (
                    <div key={c._id} className="card" style={{ marginBottom: 12, borderLeft: `4px solid var(--${c.priority === 'urgent' ? 'red' : c.priority === 'high' ? 'orange' : c.priority === 'medium' ? 'yellow' : 'green'})` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <div style={{ fontWeight: 700 }}>{c.title}</div>
                        <span className={`badge badge-${c.status === 'resolved' ? 'green' : c.status === 'in_progress' ? 'blue' : 'yellow'}`}>{c.status.replace('_', ' ')}</span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 8 }}>{c.description}</div>
                      {c.wardenNote && (
                        <div style={{ padding: '8px 12px', background: 'rgba(59,130,246,0.08)', borderRadius: 8, fontSize: 12 }}>
                          📝 Warden: {c.wardenNote}
                        </div>
                      )}
                      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 8 }}>{new Date(c.createdAt).toLocaleDateString()} · {c.category}</div>
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── APPLY MODAL ── */}
      {/* {showApplyModal && selectedHostel && (
        <div className="modal-overlay" onClick={() => setShowApplyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">🏠 Apply — {selectedHostel.name}</div>
              <button className="modal-close" onClick={() => setShowApplyModal(false)}>✕</button>
            </div>
            <div style={{ padding: '8px 0 16px', background: 'var(--glass)', borderRadius: 8, margin: '0 0 16px', padding: '12px 16px' }}>
              <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--green)' }}>₹{selectedHostel.monthlyFee?.toLocaleString()}<span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text3)' }}>/month</span></div>
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>Security: ₹{selectedHostel.securityDeposit?.toLocaleString()} · {selectedHostel.type}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Room Preference</label>
              <select className="form-select" value={applyForm.roomPreference} onChange={e => setApplyForm(p => ({ ...p, roomPreference: e.target.value }))}>
                <option value="single">Single (1 person)</option>
                <option value="double">Double (2 persons)</option>
                <option value="triple">Triple (3 persons)</option>
                <option value="quad">Quad (4 persons)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Emergency Contact Name *</label>
              <input className="form-input" placeholder="Parent/Guardian name" value={applyForm.emergencyContact} onChange={e => setApplyForm(p => ({ ...p, emergencyContact: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Emergency Phone *</label>
              <input className="form-input" value={applyForm.emergencyPhone} onChange={e => setApplyForm(p => ({ ...p, emergencyPhone: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Medical Info (optional)</label>
              <textarea className="form-textarea" rows={2} placeholder="Allergies, conditions..." value={applyForm.medicalInfo} onChange={e => setApplyForm(p => ({ ...p, medicalInfo: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowApplyModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitApplication} disabled={applying || !applyForm.emergencyContact || !applyForm.emergencyPhone}>
                {applying ? 'Submitting...' : '✅ Submit Application'}
              </button>
            </div>
          </div>
        </div>
      )} */}
      {showApplyModal && selectedHostel && (
  <div className="modal-overlay" onClick={() => setShowApplyModal(false)}>
    <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
      <div className="modal-header">
        <div className="modal-title">🏠 Apply — {selectedHostel.name}</div>
        <button className="modal-close" onClick={() => setShowApplyModal(false)}>✕</button>
      </div>

      <div style={{ padding: '12px 16px', background: 'var(--glass)', borderRadius: 10, marginBottom: 16 }}>
        <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--green)' }}>₹{selectedHostel.monthlyFee?.toLocaleString()}<span style={{ fontSize: 13, color: 'var(--text3)' }}>/month</span></div>
        <div style={{ fontSize: 13, color: 'var(--text3)' }}>Security: ₹{selectedHostel.securityDeposit?.toLocaleString() || 0} · {selectedHostel.type}</div>
      </div>

      <div className="form-group">
        <label className="form-label">Room Preference</label>
        <select className="form-select" value={applyForm.roomPreference} onChange={e => setApplyForm(p => ({ ...p, roomPreference: e.target.value }))}>
          <option value="single">Single</option><option value="double">Double</option>
          <option value="triple">Triple</option><option value="quad">Quad (4-sharing)</option>
        </select>
      </div>

      <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 10, padding: '10px 14px', marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--yellow)', marginBottom: 4 }}>⚠️ Parent/Guardian Details Required</div>
        <div style={{ fontSize: 12, color: 'var(--text3)' }}>Your parent will receive gate pass approval emails. Their photo will be used to verify their identity.</div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label">Parent/Guardian Name *</label>
          <input className="form-input" placeholder="Full name" value={applyForm.parentName || ''} onChange={e => setApplyForm(p => ({ ...p, parentName: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Parent Email *</label>
          <input type="email" className="form-input" placeholder="parent@email.com" value={applyForm.parentEmail || ''} onChange={e => setApplyForm(p => ({ ...p, parentEmail: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Parent Phone *</label>
          <input className="form-input" value={applyForm.parentPhone || ''} onChange={e => setApplyForm(p => ({ ...p, parentPhone: e.target.value }))} />
        </div>
        <div className="form-group">
          <label className="form-label">Emergency Contact</label>
          <input className="form-input" value={applyForm.emergencyContact || ''} onChange={e => setApplyForm(p => ({ ...p, emergencyContact: e.target.value }))} />
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Parent Photo * (for gate pass verification)</label>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input type="file" accept="image/*" style={{ display: 'none' }} id="parent-photo-input"
            onChange={e => {
              const f = e.target.files[0];
              if (f) {
                const r = new FileReader();
                r.onload = ev => setApplyForm(p => ({ ...p, parentPhoto: ev.target.result }));
                r.readAsDataURL(f);
              }
            }} />
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => document.getElementById('parent-photo-input').click()}>
            {applyForm.parentPhoto ? '✅ Photo Selected' : '📷 Upload Parent Photo'}
          </button>
          {applyForm.parentPhoto && (
            <img src={applyForm.parentPhoto} alt="parent" style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', border: '2px solid var(--green)' }} />
          )}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>This photo is used by the warden to verify your parent's identity when approving gate passes.</div>
      </div>

      <div className="form-group">
        <label className="form-label">Medical Info (optional)</label>
        <textarea className="form-textarea" rows={2} value={applyForm.medicalInfo} onChange={e => setApplyForm(p => ({ ...p, medicalInfo: e.target.value }))} />
      </div>

      <div style={{ display: 'flex', gap: 12 }}>
        <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowApplyModal(false)}>Cancel</button>
        <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitApplication}
          disabled={applying || !applyForm.parentEmail || !applyForm.parentName || !applyForm.parentPhone || !applyForm.parentPhoto}>
          {applying ? 'Submitting...' : '✅ Submit Application'}
        </button>
      </div>
    </div>
  </div>
)}

      {/* ── GATE PASS MODAL ── */}
      {showGPModal && (
        <div className="modal-overlay" onClick={() => setShowGPModal(false)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">🎫 Request Gate Pass</div>
              <button className="modal-close" onClick={() => setShowGPModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Pass Type</label>
              <select className="form-select" value={gpForm.type} onChange={e => setGpForm(p => ({ ...p, type: e.target.value }))}>
                <option value="day">🌅 Day Pass</option>
                <option value="overnight">🌙 Overnight</option>
                <option value="weekend">📅 Weekend</option>
                <option value="emergency">🚨 Emergency</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Destination *</label>
              <input className="form-input" placeholder="Where are you going?" value={gpForm.destination} onChange={e => setGpForm(p => ({ ...p, destination: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Reason *</label>
              <textarea className="form-textarea" rows={2} value={gpForm.reason} onChange={e => setGpForm(p => ({ ...p, reason: e.target.value }))} />
            </div>
            <div className="form-grid">
              <div className="form-group"><label className="form-label">Out Date *</label><input type="date" className="form-input" value={gpForm.outDate} onChange={e => setGpForm(p => ({ ...p, outDate: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Out Time *</label><input type="time" className="form-input" value={gpForm.outTime} onChange={e => setGpForm(p => ({ ...p, outTime: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Return Date *</label><input type="date" className="form-input" value={gpForm.returnDate} onChange={e => setGpForm(p => ({ ...p, returnDate: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Return Time *</label><input type="time" className="form-input" value={gpForm.returnTime} onChange={e => setGpForm(p => ({ ...p, returnTime: e.target.value }))} /></div>
            </div>
            <div className="form-group">
              <label className="form-label">Contact During Leave</label>
              <input className="form-input" value={gpForm.contactDuringLeave} onChange={e => setGpForm(p => ({ ...p, contactDuringLeave: e.target.value }))} />
            </div>
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input type="checkbox" checked={gpForm.parentConsent} onChange={e => setGpForm(p => ({ ...p, parentConsent: e.target.checked }))} style={{ width: 16, height: 16 }} />
                <span style={{ fontSize: 13 }}>I have parent/guardian consent</span>
              </label>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowGPModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitGatePass} disabled={saving || !gpForm.reason || !gpForm.destination || !gpForm.outDate || !gpForm.returnDate}>
                {saving ? 'Submitting...' : '🎫 Submit Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── PAYMENT MODAL ── */}
      {showPayModal && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">💳 Submit Payment</div>
              <button className="modal-close" onClick={() => setShowPayModal(false)}>✕</button>
            </div>
            <div style={{ padding: '10px 14px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
              ⚠️ After submitting, the warden will verify your payment. Keep your transaction ID ready.
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Payment Type</label>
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
                <input className="form-input" value={payForm.month} onChange={e => setPayForm(p => ({ ...p, month: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Method *</label>
                <select className="form-select" value={payForm.paymentMethod} onChange={e => setPayForm(p => ({ ...p, paymentMethod: e.target.value }))}>
                  <option value="upi">UPI</option>
                  <option value="online">Online Banking</option>
                  <option value="bank_transfer">Bank Transfer</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Transaction ID *</label>
              <input className="form-input" placeholder="UPI/Reference number" value={payForm.transactionId} onChange={e => setPayForm(p => ({ ...p, transactionId: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" rows={2} value={payForm.notes} onChange={e => setPayForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowPayModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitPayment} disabled={saving || !payForm.amount || !payForm.transactionId}>
                {saving ? 'Submitting...' : '💳 Submit for Verification'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── DOCUMENT MODAL ── */}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">📄 Upload Document</div>
              <button className="modal-close" onClick={() => setShowDocModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Document Type *</label>
              <select className="form-select" value={docForm.type} onChange={e => setDocForm(p => ({ ...p, type: e.target.value }))}>
                {DOC_TYPES.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Document Name *</label>
              <input className="form-input" placeholder="e.g. Aadhar Card" value={docForm.name} onChange={e => setDocForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">File (max 5MB)</label>
              <input ref={fileRef} type="file" accept="image/*,application/pdf" style={{ display: 'none' }} onChange={handleFileSelect} />
              <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => fileRef.current?.click()}>
                {docForm.fileData ? '✅ File Selected' : '📁 Choose File'}
              </button>
              {docForm.fileData && <div style={{ fontSize: 12, color: 'var(--green)', marginTop: 6 }}>File ready to upload</div>}
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={uploadDoc} disabled={saving || !docForm.fileData || !docForm.name}>
                {saving ? 'Uploading...' : '📤 Upload Document'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── COMPLAINT MODAL ── */}
      {showComplaintModal && (
        <div className="modal-overlay" onClick={() => setShowComplaintModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">🔧 File a Complaint</div>
              <button className="modal-close" onClick={() => setShowComplaintModal(false)}>✕</button>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select className="form-select" value={complaintForm.category} onChange={e => setComplaintForm(p => ({ ...p, category: e.target.value }))}>
                  {COMPLAINT_CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={complaintForm.priority} onChange={e => setComplaintForm(p => ({ ...p, priority: e.target.value }))}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">🚨 Urgent</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" placeholder="Brief description of the issue" value={complaintForm.title} onChange={e => setComplaintForm(p => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea className="form-textarea" rows={3} placeholder="Detailed description of the problem..." value={complaintForm.description} onChange={e => setComplaintForm(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowComplaintModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={submitComplaint} disabled={saving || !complaintForm.title || !complaintForm.description}>
                {saving ? 'Submitting...' : '📨 Submit Complaint'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CHECKOUT MODAL ── */}
      {showCheckoutModal && (
        <div className="modal-overlay" onClick={() => setShowCheckoutModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">🚪 Request Checkout</div>
              <button className="modal-close" onClick={() => setShowCheckoutModal(false)}>✕</button>
            </div>
            <div style={{ padding: '12px 16px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, fontSize: 13, marginBottom: 16, color: 'var(--text2)' }}>
              ⚠️ Requesting checkout will notify the warden. Any pending dues must be cleared before checkout.
            </div>
            <div className="form-group">
              <label className="form-label">Reason for Checkout *</label>
              <textarea className="form-textarea" rows={3} placeholder="Why are you checking out?" value={checkoutReason} onChange={e => setCheckoutReason(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowCheckoutModal(false)}>Cancel</button>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={requestCheckout} disabled={saving || !checkoutReason}>
                {saving ? 'Submitting...' : '🚪 Submit Checkout Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}