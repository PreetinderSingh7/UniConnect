import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';

const TYPE_BADGE = { 'on-campus': 'badge-green', 'off-campus': 'badge-cyan', 'internship': 'badge-purple', 'ppo': 'badge-yellow' };
const STATUS_BADGE = { active: 'badge-green', closed: 'badge-red', upcoming: 'badge-yellow' };

export default function StudentPlacement() {
  const { user } = useAuth();
  const [placements, setPlacements] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { api.get('/placement').then(r => setPlacements(r.data)).catch(() => {}); }, []);

  const year = user?.year;
  if (year < 3) {
    return (
      <div className="page-layout">
        <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
        <div className="main-content">
          <Navbar setMobileOpen={setMobileOpen} />
          <div className="page-body">
            <div className="empty-state" style={{ marginTop: 60 }}>
              <div className="empty-state-icon">🔒</div>
              <h3>Placements available from Year 3</h3>
              <p style={{ color: 'var(--text3)', fontSize: 14, marginTop: 8 }}>You're in Year {year}. Hang tight — placement drives will be visible when you reach Year 3!</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const filtered = placements.filter(p => {
    const matchFilter = filter === 'all' || p.type === filter;
    const matchSearch = p.company.toLowerCase().includes(search.toLowerCase()) || p.title.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">💼 Placements</div><div className="section-subtitle">Opportunities for Year {year} students</div></div>
          </div>

          <div className="card" style={{ marginBottom: 20, padding: 16 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <input className="form-input" style={{ flex: 1, minWidth: 200 }} placeholder="🔍 Search company or role..." value={search} onChange={e => setSearch(e.target.value)} />
              <select className="form-select" style={{ width: 'auto' }} value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="all">All Types</option>
                <option value="on-campus">On Campus</option>
                <option value="off-campus">Off Campus</option>
                <option value="internship">Internship</option>
                <option value="ppo">PPO</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">💼</div><h3>No placements yet</h3><p style={{ color: 'var(--text3)', fontSize: 13 }}>Check back soon!</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {filtered.map(p => (
                <div key={p._id} className="card" style={{ padding: 24 }}>
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ width: 60, height: 60, borderRadius: 14, background: 'linear-gradient(135deg,#1a1a3e,#2d1b69)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, flexShrink: 0, border: '1px solid var(--border)' }}>🏢</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                        <div>
                          <div style={{ fontSize: 19, fontWeight: 800 }}>{p.title}</div>
                          <div style={{ fontSize: 14, color: 'var(--cyan)', fontWeight: 600, marginTop: 2 }}>{p.company}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <span className={`badge ${TYPE_BADGE[p.type] || 'badge-purple'}`}>{p.type}</span>
                          <span className={`badge ${STATUS_BADGE[p.status] || 'badge-green'}`}>{p.status}</span>
                        </div>
                      </div>
                      <p style={{ fontSize: 14, color: 'var(--text3)', lineHeight: 1.6, marginBottom: 14 }}>{p.description}</p>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 10, marginBottom: 14 }}>
                        {[['💰 Package', p.package || 'Not disclosed'], ['📍 Location', p.location || 'Not specified'], ['📅 Deadline', p.deadline ? new Date(p.deadline).toLocaleDateString() : 'Open'], ['📊 Min Attendance', `${p.minAttendance}%`], ['📝 Min Marks', `${p.minMarks}%`]].map(([l, v]) => (
                          <div key={l} style={{ background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px' }}>
                            <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 2 }}>{l}</div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{v}</div>
                          </div>
                        ))}
                      </div>
                      {p.requirements?.length > 0 && (
                        <div style={{ marginBottom: 14 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3)', marginBottom: 6 }}>REQUIREMENTS</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {p.requirements.map((r, i) => <span key={i} className="badge badge-purple">{r}</span>)}
                          </div>
                        </div>
                      )}
                      {p.applyLink && p.status === 'active' && (
                        <a href={p.applyLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm" style={{ textDecoration: 'none', display: 'inline-flex' }}>🚀 Apply Now</a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}