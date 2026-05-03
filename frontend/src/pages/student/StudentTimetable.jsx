import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_COLORS = {
  Monday: '#3b82f6', Tuesday: '#6366f1', Wednesday: '#8b5cf6',
  Thursday: '#06b6d4', Friday: '#10b981', Saturday: '#f59e0b',
};

export default function StudentTimetable() {
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState(DAYS[new Date().getDay() === 0 ? 0 : new Date().getDay() - 1]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  const today = DAYS[new Date().getDay() === 0 ? 0 : new Date().getDay() - 1];

  useEffect(() => {
    const load = async () => {
      try {
        // Route now auto-filters by student's year
        const { data } = await api.get('/timetable');
        setTimetables(Array.isArray(data) ? data : []);
      } catch {}
      finally { setLoading(false); }
    };
    load();
  }, []);

  // Collect all slots across timetables for the selected day
  const daySlots = [];
  for (const tt of timetables) {
    for (const slot of tt.slots || []) {
      if (slot.day === selectedDay) {
        daySlots.push({ ...slot, year: tt.year, department: tt.department, session: tt.session });
      }
    }
  }
  daySlots.sort((a, b) => a.startTime.localeCompare(b.startTime));

  // All slots across all days
  const allSlots = {};
  for (const day of DAYS) {
    allSlots[day] = [];
    for (const tt of timetables) {
      for (const slot of tt.slots || []) {
        if (slot.day === day) allSlots[day].push({ ...slot, year: tt.year });
      }
    }
    allSlots[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  const nowTime = `${String(new Date().getHours()).padStart(2,'0')}:${String(new Date().getMinutes()).padStart(2,'0')}`;
  const isCurrentSlot = (slot) => selectedDay === today && nowTime >= slot.startTime && nowTime <= slot.endTime;

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar title="Timetable" onMenuClick={() => setMobileOpen(true)} />
        <div className="page-body">

          <div className="dash-header">
            <div className="dash-greeting">Year {user?.year} · {user?.section && `Section ${user.section}`}</div>
            <div className="dash-name">📅 My Timetable</div>
            <div className="dash-meta">{user?.department || 'All Departments'}</div>
          </div>

          {loading ? (
            <div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading timetable...</p></div>
          ) : timetables.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📅</div>
              <h3>No Timetable Yet</h3>
              <p style={{ color: 'var(--text3)' }}>Your timetable for Year {user?.year} hasn't been uploaded yet. Check back later.</p>
            </div>
          ) : (
            <>
              {/* Day tabs */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 24, overflowX: 'auto', paddingBottom: 4 }}>
                {DAYS.map(day => {
                  const isToday = day === today;
                  const slotCount = allSlots[day]?.length || 0;
                  return (
                    <button key={day} onClick={() => setSelectedDay(day)}
                      style={{
                        padding: '10px 18px', borderRadius: 10, border: '1px solid',
                        borderColor: selectedDay === day ? DAY_COLORS[day] : 'var(--border)',
                        background: selectedDay === day ? `${DAY_COLORS[day]}20` : 'var(--glass)',
                        color: selectedDay === day ? DAY_COLORS[day] : 'var(--text3)',
                        fontWeight: 700, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s',
                        whiteSpace: 'nowrap', fontFamily: 'Inter', position: 'relative',
                      }}>
                      {isToday && <span style={{ position: 'absolute', top: -4, right: -4, width: 8, height: 8, borderRadius: '50%', background: 'var(--green)' }} />}
                      {day.slice(0, 3)}
                      {slotCount > 0 && <span style={{ marginLeft: 6, background: selectedDay === day ? DAY_COLORS[day] : 'var(--border)', color: selectedDay === day ? '#fff' : 'var(--text3)', borderRadius: 10, padding: '1px 6px', fontSize: 10 }}>{slotCount}</span>}
                    </button>
                  );
                })}
              </div>

              {/* Slots for selected day */}
              {daySlots.length === 0 ? (
                <div className="empty-state" style={{ padding: '40px 24px' }}>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>🎉</div>
                  <h3>No classes on {selectedDay}</h3>
                  <p style={{ color: 'var(--text3)' }}>{selectedDay === today ? "Enjoy your free day!" : "Free day!"}</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {daySlots.map((slot, i) => {
                    const isNow = isCurrentSlot(slot);
                    const color = DAY_COLORS[selectedDay];
                    return (
                      <div key={i} style={{
                        background: isNow ? `${color}18` : 'var(--card)',
                        border: `1px solid ${isNow ? color : 'var(--border)'}`,
                        borderRadius: 14, padding: '18px 20px',
                        display: 'flex', gap: 16, alignItems: 'center',
                        transition: 'all 0.2s',
                        boxShadow: isNow ? `0 0 20px ${color}30` : 'none',
                      }}>
                        {/* Time block */}
                        <div style={{ width: 72, flexShrink: 0, textAlign: 'center' }}>
                          <div style={{ fontFamily: 'Space Grotesk', fontWeight: 900, fontSize: 14, color: isNow ? color : 'var(--text)' }}>{slot.startTime}</div>
                          <div style={{ width: 1, height: 16, background: 'var(--border)', margin: '4px auto' }} />
                          <div style={{ fontFamily: 'Space Grotesk', fontSize: 13, color: 'var(--text3)' }}>{slot.endTime}</div>
                          {isNow && (
                            <div style={{ marginTop: 4, padding: '2px 6px', background: color, color: '#fff', borderRadius: 6, fontSize: 9, fontWeight: 700 }}>NOW</div>
                          )}
                        </div>

                        {/* Divider */}
                        <div style={{ width: 3, height: 60, borderRadius: 3, background: isNow ? color : 'var(--border)', flexShrink: 0 }} />

                        {/* Content */}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 4, color: isNow ? color : 'var(--text)' }}>{slot.subject}</div>
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            {slot.teacherName && <span style={{ fontSize: 12, color: 'var(--text3)' }}>👨‍🏫 {slot.teacherName}</span>}
                            {slot.room && <span style={{ fontSize: 12, color: 'var(--text3)' }}>🚪 Room {slot.room}</span>}
                          </div>
                        </div>

                        {/* Duration */}
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          {(() => {
                            const [sh, sm] = slot.startTime.split(':').map(Number);
                            const [eh, em] = slot.endTime.split(':').map(Number);
                            const mins = (eh * 60 + em) - (sh * 60 + sm);
                            return <div style={{ fontSize: 13, color: 'var(--text3)' }}>{mins} min</div>;
                          })()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}