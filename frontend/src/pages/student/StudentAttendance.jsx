import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';

export default function StudentAttendance() {
  const [attendance, setAttendance] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { api.get('/student/attendance').then(r => setAttendance(r.data)).catch(() => {}); }, []);

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">📅 Attendance</div><div className="section-subtitle">Subject-wise breakdown</div></div>
          </div>
          {attendance.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📅</div><h3>No attendance data yet</h3></div>
          ) : (
            <div className="attendance-cards">
              {attendance.map((a, i) => {
                const pct = Number(a.percentage);
                const color = pct >= 75 ? 'var(--green)' : pct >= 60 ? 'var(--yellow)' : 'var(--red)';
                const fillClass = pct >= 75 ? 'green' : pct >= 60 ? 'yellow' : 'red';
                return (
                  <div key={i} className="att-card">
                    <div className="att-subject">{a.classroom?.subject?.name || a.classroom?.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 12 }}>{a.classroom?.subject?.code}</div>
                    <div className="att-stats">
                      <div className="att-stat"><div className="att-stat-val" style={{ color: 'var(--green)' }}>{a.present}</div><div className="att-stat-lab">Present</div></div>
                      <div className="att-stat"><div className="att-stat-val" style={{ color: 'var(--red)' }}>{a.total - a.present}</div><div className="att-stat-lab">Absent</div></div>
                      <div className="att-stat"><div className="att-stat-val">{a.total}</div><div className="att-stat-lab">Total</div></div>
                    </div>
                    <div className="progress-bar" style={{ marginBottom: 8 }}>
                      <div className={`progress-fill ${fillClass}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, fontSize: 20, color, fontFamily: 'Space Grotesk' }}>{pct}%</span>
                      <span className={`badge ${pct >= 75 ? 'badge-green' : pct >= 60 ? 'badge-yellow' : 'badge-red'}`}>{pct >= 75 ? 'Good' : pct >= 60 ? 'At Risk' : 'Low'}</span>
                    </div>
                    {pct < 75 && <div className="att-warning">⚠️ Below 75% threshold — parent notified</div>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}