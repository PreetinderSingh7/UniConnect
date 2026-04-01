import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts';

export default function StudentMarks() {
  const [marks, setMarks] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { api.get('/student/marks').then(r => setMarks(r.data)).catch(() => {}); }, []);

  const getClass = (v) => v >= 75 ? 'high' : v >= 50 ? 'mid' : 'low';

  const chartData = marks.map(m => ({
    subject: m.classroom?.subject?.name?.slice(0, 10) || 'N/A',
    ST1: m.st1, ST2: m.st2, ST3: m.st3, End: m.endTerm,
  }));

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">📊 Academic Marks</div><div className="section-subtitle">ST1, ST2, ST3 & End Term</div></div>
          </div>

          {marks.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📊</div><h3>No marks available yet</h3></div>
          ) : (
            <>
              {chartData.length > 0 && (
                <div className="card" style={{ marginBottom: 24, height: 300 }}>
                  <div className="section-title" style={{ marginBottom: 16 }}>Performance Overview</div>
                  <ResponsiveContainer width="100%" height={220}>
                    <RadarChart data={chartData}>
                      <PolarGrid stroke="rgba(255,255,255,0.1)" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Radar name="ST1" dataKey="ST1" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.2} />
                      <Radar name="End" dataKey="End" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.15} />
                      <Tooltip contentStyle={{ background: '#1a1a3e', border: '1px solid rgba(124,58,237,0.3)', borderRadius: 8, color: '#f8fafc' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="card">
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead><tr><th>Subject</th><th>ST1 /100</th><th>ST2 /100</th><th>ST3 /100</th><th>End Term /100</th><th>Avg</th></tr></thead>
                    <tbody>
                      {marks.map(m => {
                        const avg = ((m.st1 + m.st2 + m.st3 + m.endTerm) / 4).toFixed(1);
                        return (
                          <tr key={m._id}>
                            <td><span className="marks-subject">{m.classroom?.subject?.name}</span><br/><small style={{ color: 'var(--text3)' }}>{m.classroom?.subject?.code}</small></td>
                            <td><span className={`marks-score ${getClass(m.st1)}`}>{m.st1}</span></td>
                            <td><span className={`marks-score ${getClass(m.st2)}`}>{m.st2}</span></td>
                            <td><span className={`marks-score ${getClass(m.st3)}`}>{m.st3}</span></td>
                            <td><span className={`marks-score ${getClass(m.endTerm)}`}>{m.endTerm}</span></td>
                            <td><strong style={{ fontSize: 16, color: Number(avg) >= 60 ? 'var(--green)' : 'var(--red)', fontFamily: 'Space Grotesk' }}>{avg}</strong></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}