import { useState, useEffect } from 'react';
import axios from '../../utils/api';
import toast from 'react-hot-toast';
import '../../styles/hostel.css';

export default function HostelRooms() {
  const [rooms, setRooms] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('rooms');
  const [actionModal, setActionModal] = useState(null);
  const [selectedRoom, setSelectedRoom] = useState('');
  const [remarks, setRemarks] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    Promise.all([
      axios.get('/warden/rooms'),
      axios.get('/warden/allocations?status=pending')
    ]).then(([rRes, aRes]) => {
      setRooms(rRes.data);
      setAllocations(aRes.data);
    }).catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  const handleApprove = async () => {
    setProcessing(true);
    try {
      await axios.put(`/warden/allocations/${actionModal._id}`, {
        action: 'approve', roomId: selectedRoom || undefined, notes: remarks
      });
      toast.success('Application approved! Student notified via email.');
      setAllocations(prev => prev.filter(a => a._id !== actionModal._id));
      if (selectedRoom) {
        setRooms(prev => prev.map(r =>
          r._id === selectedRoom ? { ...r, occupied: r.occupied + 1 } : r
        ));
      }
      setActionModal(null); setSelectedRoom(''); setRemarks('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
    setProcessing(false);
  };

  const handleReject = async (alloc) => {
    try {
      await axios.put(`/warden/allocations/${alloc._id}`, { action: 'reject', notes: 'Rejected by warden' });
      toast.success('Application rejected');
      setAllocations(prev => prev.filter(a => a._id !== alloc._id));
    } catch {
      toast.error('Failed to reject');
    }
  };

  if (loading) return <div className="page-body"><div className="empty-state">Loading...</div></div>;

  return (
    <div className="page-body">
      <div className="section-header">
        <h2 className="section-title">🚪 Rooms & Applications</h2>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        <button className={`btn btn-sm ${activeTab === 'rooms' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('rooms')}>🚪 Rooms</button>
        <button className={`btn btn-sm ${activeTab === 'applications' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('applications')}>
          ⏳ Applications {allocations.length > 0 && `(${allocations.length})`}
        </button>
      </div>

      {activeTab === 'rooms' && (
        <>
          <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
            {[
              { label: 'Total Rooms', value: rooms.length, color: 'var(--cyan)' },
              { label: 'Available', value: rooms.filter(r => r.isAvailable).length, color: 'var(--green)' },
              { label: 'Full', value: rooms.filter(r => !r.isAvailable).length, color: 'var(--red)' },
              { label: 'Total Capacity', value: rooms.reduce((s, r) => s + r.capacity, 0), color: 'var(--purple)' },
            ].map(s => (
              <div key={s.label} className="stat-card" style={{ minWidth: 130 }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 12, color: 'var(--text2)' }}>{s.label}</div>
              </div>
            ))}
          </div>

          <div className="room-grid">
            {rooms.map(r => (
              <div key={r._id} className={`room-tile ${r.isAvailable ? 'available' : 'full'}`}>
                <h4>Room {r.roomNumber}</h4>
                <p>Floor {r.floor} • {r.type}</p>
                <p className="room-occupancy" style={{ color: r.occupied >= r.capacity ? 'var(--red)' : 'var(--green)' }}>
                  {r.occupied}/{r.capacity} occupied
                </p>
                {r.amenities?.length > 0 && (
                  <p style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>{r.amenities.join(', ')}</p>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {activeTab === 'applications' && (
        <div>
          {allocations.length === 0 ? (
            <div className="empty-state">No pending applications 🎉</div>
          ) : allocations.map(a => (
            <div key={a._id} style={{ background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 12, padding: '18px 20px', marginBottom: 12, display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 700, color: 'var(--text)', fontSize: 15 }}>{a.studentId?.name}</p>
                <p style={{ fontSize: 13, color: 'var(--text2)' }}>{a.studentId?.rollNumber} • Year {a.studentId?.year} {a.studentId?.section} • {a.studentId?.department}</p>
                {a.notes && <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>Note: {a.notes}</p>}
                <p style={{ fontSize: 12, color: 'var(--text3)' }}>Applied: {new Date(a.createdAt).toLocaleDateString()}</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-success btn-sm" onClick={() => setActionModal(a)}>✅ Assign Room</button>
                <button className="btn btn-danger btn-sm" onClick={() => handleReject(a)}>❌ Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {actionModal && (
        <div className="modal-overlay" onClick={() => setActionModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 12 }}>Approve Application</h3>
            <p style={{ color: 'var(--text2)', marginBottom: 16, fontSize: 14 }}>
              Approving <strong>{actionModal.studentId?.name}</strong>
            </p>
            <label className="form-label">Assign Room (optional)</label>
            <select className="form-select" value={selectedRoom} onChange={e => setSelectedRoom(e.target.value)} style={{ marginBottom: 12 }}>
              <option value="">No room assigned yet</option>
              {rooms.filter(r => r.isAvailable).map(r => (
                <option key={r._id} value={r._id}>
                  Room {r.roomNumber} — Floor {r.floor} — {r.type} ({r.occupied}/{r.capacity})
                </option>
              ))}
            </select>
            <label className="form-label">Remarks</label>
            <input className="form-input" value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Optional" style={{ marginBottom: 16 }} />
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-success" onClick={handleApprove} disabled={processing}>
                {processing ? 'Processing...' : '✅ Approve'}
              </button>
              <button className="btn btn-secondary" onClick={() => setActionModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}