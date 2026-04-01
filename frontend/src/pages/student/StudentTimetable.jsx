import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const DAY_COLORS = { Monday:'#7c3aed', Tuesday:'#06b6d4', Wednesday:'#ec4899', Thursday:'#10b981', Friday:'#f59e0b', Saturday:'#6366f1' };

export default function StudentTimetable() {
  const { user } = useAuth();
  const [timetables, setTimetables] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDay, setActiveDay] = useState('Monday');

  useEffect(() => {
    api.get(`/timetable?year=${user?.year}&department=${user?.department || ''}`)
      .then(r => setTimetables(r.data)).catch(() => {});
  }, [user]);

  const slots = timetables.flatMap(t => t.slots || []).filter(s => s.day === activeDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const todayName = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()];

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">🗓️ Timetable</div><div className="section-subtitle">Year {user?.year} • {user?.department}</div></div>
          </div>

          {timetables.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">🗓️</div><h3>No timetable uploaded yet</h3><p style={{ color: 'var(--text3)', fontSize: 13 }}>Your admin will upload your timetable soon</p></div>
          ) : (
            <>
              {/* Day tabs */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 24, overflowX: 'auto', paddingBottom: 4 }}>
                {DAYS.map(d => (
                  <button key={d} onClick={() => setActiveDay(d)}
                    style={{ padding: '9px 18px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, fontFamily: 'Inter,sans-serif', transition: 'all 0.2s', whiteSpace: 'nowrap', flexShrink: 0,
                      background: activeDay === d ? DAY_COLORS[d] : 'var(--glass)',
                      color: activeDay === d ? '#fff' : d === todayName ? DAY_COLORS[d] : 'var(--text3)',
                      border: d === todayName ? `1px solid ${DAY_COLORS[d]}` : '1px solid transparent',
                      boxShadow: activeDay === d ? `0 4px 15px ${DAY_COLORS[d]}40` : 'none',
                    }}>
                    {d} {d === todayName && '• Today'}
                  </button>
                ))}
              </div>

              {slots.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">😴</div><h3>No classes on {activeDay}</h3></div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {slots.map((s, i) => (
                    <div key={i} className="card" style={{ padding: 20, borderLeft: `4px solid ${DAY_COLORS[activeDay]}`, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
                      <div style={{ textAlign: 'center', minWidth: 80 }}>
                        <div style={{ fontSize: 15, fontWeight: 800, color: DAY_COLORS[activeDay], fontFamily: 'Space Grotesk' }}>{s.startTime}</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)', margin: '2px 0' }}>to</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text2)', fontFamily: 'Space Grotesk' }}>{s.endTime}</div>
                      </div>
                      <div style={{ width: 1, height: 50, background: 'var(--border)', flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>{s.subject}</div>
                        <div style={{ fontSize: 13, color: 'var(--text3)' }}>
                          {s.teacherName && <span>👨‍🏫 {s.teacherName}</span>}
                          {s.room && <span style={{ marginLeft: 12 }}>🚪 {s.room}</span>}
                        </div>
                      </div>
                      {activeDay === todayName && (
                        <span className="badge badge-green" style={{ fontSize: 11 }}>Today</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}