import { useState, useEffect } from 'react';
import axios from '../../utils/api';
import toast from 'react-hot-toast';
import '../../styles/hostel.css';

export default function GatePassApprovals() {
  const [passes, setPasses] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [actionModal, setActionModal] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => { fetchPasses(); }, [filter]);

  const fetchPasses = async () => {
    setLoading(true);
    try {
      const r = await axios.get(`/warden/gatepasses?status=${filter}`);
      setPasses(r.data);
    } catch {
      toast.error('Failed to load gate passes');
    }
    setLoading(false);
  };

  const handleAction = async (action) => {
    setProcessing(true);
    try {
      await axios.put(`/warden/gatepasses/${actionModal._id}`, { action, remarks });
      toast.success(`Gate pass ${action}d! Student has been notified via email.`);
      setActionModal(null);
      setRemarks('');
      fetchPasses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
    setProcessing(false);
  };

  return (
    <div className="page-body">
      <div className="section-header">
        <h2 className="section-title">🎫 Gate Pass Approvals</h2>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {['pending', 'approved', 'rejected'].map(s => (
          <button
            key={s}
            className={`btn btn-sm ${filter === s ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter(s)}
          >
            {s === 'pending' ? '⏳' : s === 'approved' ? '✅' : '❌'} {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="empty-state">Loading...</div>
      ) : passes.length === 0 ? (
        <div className="empty-state">No {filter} gate passes</div>
      ) : (
        passes.map(gp => (
          <div key={gp._id} className="gatepass-card">
            <div className={`gatepass-icon ${gp.status}`}>
              {gp.status === 'pending' ? '⏳' : gp.status === 'approved' ? '✅' : '❌'}
            </div>
            <div className="gatepass-info">
              <h4>{gp.studentId?.name} <span style={{ fontWeight: 400, color: 'var(--text2)', fontSize: 12 }}>({gp.studentId?.rollNumber} • Y{gp.studentId?.year}{gp.studentId?.section})</span></h4>
              <p><strong>Purpose:</strong> {gp.purpose}</p>
              <p><strong>Destination:</strong> {gp.destination}</p>
              <p>🚶 <strong>Out:</strong> {new Date(gp.outDate).toLocaleString()} &nbsp; <strong>Return:</strong> {new Date(gp.returnDate).toLocaleString()}</p>
              {gp.parentContact && <p>📞 Parent: {gp.parentContact}</p>}
              {gp.passCode && <div className="gatepass-code">{gp.passCode}</div>}
              {gp.remarks && <p style={{ color: 'var(--text3)', fontStyle: 'italic' }}>Remarks: {gp.remarks}</p>}
              <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>
                Requested: {new Date(gp.createdAt).toLocaleString()}
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
              {gp.status === 'pending' && (
                <>
                  <button className="btn btn-success btn-sm" onClick={() => setActionModal({ ...gp, action: 'approve' })}>✅ Approve</button>
                  <button className="btn btn-danger btn-sm" onClick={() => setActionModal({ ...gp, action: 'reject' })}>❌ Reject</button>
                </>
              )}
            </div>
          </div>
        ))
      )}

      {actionModal && (
        <div className="modal-overlay" onClick={() => setActionModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 8 }}>
              {actionModal.action === 'approve' ? '✅ Approve Gate Pass' : '❌ Reject Gate Pass'}
            </h3>
            <p style={{ color: 'var(--text2)', marginBottom: 16, fontSize: 14 }}>
              {actionModal.studentId?.name} — {actionModal.purpose}
            </p>
            <label className="form-label">Remarks (optional)</label>
            <textarea
              className="form-textarea"
              placeholder="Add any remarks or instructions..."
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              rows={3}
              style={{ marginBottom: 16 }}
            />
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                className={`btn ${actionModal.action === 'approve' ? 'btn-success' : 'btn-danger'}`}
                onClick={() => handleAction(actionModal.action)}
                disabled={processing}
              >
                {processing ? 'Processing...' : actionModal.action === 'approve' ? '✅ Confirm Approve' : '❌ Confirm Reject'}
              </button>
              <button className="btn btn-secondary" onClick={() => setActionModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}