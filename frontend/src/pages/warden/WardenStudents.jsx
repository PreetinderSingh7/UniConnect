import { useState, useEffect } from 'react';
import axios from '../../utils/api';
import toast from 'react-hot-toast';

export default function WardenStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [checkoutModal, setCheckoutModal] = useState(null);

  useEffect(() => {
    axios.get('/warden/students')
      .then(r => setStudents(r.data))
      .catch(() => toast.error('Failed to load students'))
      .finally(() => setLoading(false));
  }, []);

  const handleCheckout = async (allocationId) => {
    try {
      await axios.put(`/warden/allocations/${allocationId}`, { action: 'checkout' });
      toast.success('Student checked out');
      setCheckoutModal(null);
      setStudents(prev => prev.filter(s => s._id !== allocationId));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const filtered = students.filter(s =>
    s.studentId?.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.studentId?.rollNumber?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="page-body"><div className="empty-state">Loading...</div></div>;

  return (
    <div className="page-body">
      <div className="section-header">
        <h2 className="section-title">👥 Hostel Students</h2>
        <span className="badge badge-cyan">{students.length} residents</span>
      </div>

      <input
        className="form-input"
        placeholder="🔍 Search by name or roll number..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        style={{ marginBottom: 20, maxWidth: 360 }}
      />

      {filtered.length === 0 ? (
        <div className="empty-state">No students found</div>
      ) : (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll No</th>
                <th>Year/Sec</th>
                <th>Room</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(a => (
                <tr key={a._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {a.studentId?.avatar
                        ? <img src={a.studentId.avatar} alt="" style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} />
                        : <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 13 }}>{a.studentId?.name?.[0]}</div>
                      }
                      <span style={{ fontWeight: 600, color: 'var(--text)' }}>{a.studentId?.name}</span>
                    </div>
                  </td>
                  <td>{a.studentId?.rollNumber}</td>
                  <td>Y{a.studentId?.year} {a.studentId?.section}</td>
                  <td>{a.roomId?.roomNumber || <span style={{ color: 'var(--text3)' }}>Unassigned</span>}</td>
                  <td>{a.studentId?.phone || '—'}</td>
                  <td>
                    <span className={`badge badge-${a.status === 'approved' ? 'green' : 'yellow'}`}>{a.status}</span>
                  </td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => setCheckoutModal(a)}>🚪 Checkout</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {checkoutModal && (
        <div className="modal-overlay" onClick={() => setCheckoutModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 12 }}>Confirm Checkout</h3>
            <p style={{ color: 'var(--text2)', marginBottom: 20 }}>
              Check out <strong>{checkoutModal.studentId?.name}</strong> from room {checkoutModal.roomId?.roomNumber || 'N/A'}?
              This will free up the room and update their hostel status.
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-danger" onClick={() => handleCheckout(checkoutModal._id)}>✅ Confirm Checkout</button>
              <button className="btn btn-secondary" onClick={() => setCheckoutModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}