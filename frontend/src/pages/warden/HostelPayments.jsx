import { useState, useEffect, useRef } from 'react';
import axios from '../../utils/api';
import toast from 'react-hot-toast';
import '../../styles/hostel.css';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function HostelPayments() {
  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [printData, setPrintData] = useState(null);
  const [form, setForm] = useState({
    studentId: '', amount: '', month: new Date().getMonth() + 1,
    year: new Date().getFullYear(), paymentMode: 'cash', remarks: ''
  });
  const printRef = useRef();

  useEffect(() => {
    Promise.all([
      axios.get('/warden/payments'),
      axios.get('/warden/students')
    ]).then(([pRes, sRes]) => {
      setPayments(pRes.data);
      setStudents(sRes.data);
    }).catch(() => toast.error('Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async () => {
    if (!form.studentId || !form.amount) return toast.error('Fill required fields');
    try {
      const r = await axios.post('/warden/payments', form);
      setPayments(prev => [r.data.payment, ...prev]);
      toast.success('Payment recorded!');
      setShowAdd(false);
      setForm({ studentId: '', amount: '', month: new Date().getMonth() + 1, year: new Date().getFullYear(), paymentMode: 'cash', remarks: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handlePrint = (p) => {
    setPrintData(p);
    setTimeout(() => window.print(), 300);
  };

  if (loading) return <div className="page-body"><div className="empty-state">Loading...</div></div>;

  return (
    <div className="page-body">
      <div className="section-header">
        <h2 className="section-title">💰 Hostel Payments</h2>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Record Payment</button>
      </div>

      {payments.length === 0 ? (
        <div className="empty-state">No payment records yet</div>
      ) : (
        payments.map(p => (
          <div key={p._id} className="payment-receipt">
            <div className="receipt-header">
              <div>
                <p style={{ fontWeight: 700, color: 'var(--text)', fontSize: 15 }}>
                  {p.studentId?.name} <span style={{ color: 'var(--text3)', fontWeight: 400 }}>({p.studentId?.rollNumber})</span>
                </p>
                <p style={{ fontSize: 13, color: 'var(--text2)' }}>{MONTHS[p.month - 1]} {p.year}</p>
                <p className="receipt-number">Receipt: {p.receiptNumber}</p>
              </div>
              <div>
                <div className="receipt-amount">₹{p.amount?.toLocaleString()}</div>
                <span className={`badge badge-${p.status === 'paid' ? 'green' : 'yellow'}`}>{p.status}</span>
              </div>
            </div>
            <div className="receipt-meta">
              <span><strong>Mode:</strong> {p.paymentMode?.toUpperCase()}</span>
              <span><strong>Date:</strong> {new Date(p.paymentDate).toLocaleDateString()}</span>
              <span><strong>By:</strong> {p.recordedBy?.name}</span>
              {p.remarks && <span><strong>Note:</strong> {p.remarks}</span>}
            </div>
            <button className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => handlePrint(p)}>
              🖨️ Print Receipt
            </button>
          </div>
        ))
      )}

      {/* Add Payment Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 20 }}>💰 Record Payment</h3>
            <div style={{ display: 'grid', gap: 14 }}>
              <div>
                <label className="form-label">Student *</label>
                <select className="form-select" value={form.studentId} onChange={e => setForm({ ...form, studentId: e.target.value })}>
                  <option value="">Select student...</option>
                  {students.map(a => (
                    <option key={a.studentId?._id} value={a.studentId?._id}>
                      {a.studentId?.name} ({a.studentId?.rollNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Amount (₹) *</label>
                  <input className="form-input" type="number" placeholder="5000" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} />
                </div>
                <div>
                  <label className="form-label">Payment Mode</label>
                  <select className="form-select" value={form.paymentMode} onChange={e => setForm({ ...form, paymentMode: e.target.value })}>
                    {['cash', 'online', 'upi', 'cheque'].map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Month</label>
                  <select className="form-select" value={form.month} onChange={e => setForm({ ...form, month: parseInt(e.target.value) })}>
                    {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Year</label>
                  <input className="form-input" type="number" value={form.year} onChange={e => setForm({ ...form, year: parseInt(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="form-label">Remarks</label>
                <input className="form-input" placeholder="Optional note" value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button className="btn btn-primary" onClick={handleAdd}>✅ Record Payment</button>
                <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print receipt (hidden) */}
      {printData && (
        <div className="print-area" style={{ display: 'none' }}>
          <h2>UniConnect — Hostel Payment Receipt</h2>
          <hr />
          <p><strong>Student:</strong> {printData.studentId?.name} ({printData.studentId?.rollNumber})</p>
          <p><strong>Receipt No:</strong> {printData.receiptNumber}</p>
          <p><strong>Month:</strong> {MONTHS[printData.month - 1]} {printData.year}</p>
          <p><strong>Amount:</strong> ₹{printData.amount}</p>
          <p><strong>Payment Mode:</strong> {printData.paymentMode?.toUpperCase()}</p>
          <p><strong>Date:</strong> {new Date(printData.paymentDate).toLocaleDateString()}</p>
          <p><strong>Status:</strong> {printData.status?.toUpperCase()}</p>
          {printData.remarks && <p><strong>Remarks:</strong> {printData.remarks}</p>}
          <hr />
          <p style={{ fontSize: 12 }}>Warden Signature: ____________________</p>
        </div>
      )}
    </div>
  );
}