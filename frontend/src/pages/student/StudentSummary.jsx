import { useState, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import '../../styles/hostel.css';

export default function StudentSummary() {
  const [summary, setSummary] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [generatedAt, setGeneratedAt] = useState(null);
  const { user } = useAuth();

  useEffect(() => { fetchAlerts(); }, []);

  const fetchAlerts = async () => {
    setAlertsLoading(true);
    try {
      const { data } = await api.get('/summary/login-brief');
      setAlerts(data.alerts || []);
    } catch (e) { console.error(e); }
    finally { setAlertsLoading(false); }
  };

  const generateSummary = async () => {
    setLoading(true);
    setSummary('');
    try {
      const { data: res } = await api.post('/summary/analyze');
      setSummary(res.summary);
      setData(res.data);
      setGeneratedAt(res.generatedAt);
      toast.success('AI Summary generated!');
    } catch (e) { toast.error('Failed to generate summary. Check your AI API key.'); }
    finally { setLoading(false); }
  };

  const alertIcon = { attendance: '📅', assignment: '📝', placement: '💼', approval: '⏳', gatepass: '🎫', application: '📋' };
  const severityLabel = { high: 'Urgent', medium: 'Attention', low: 'Info' };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar title="AI Summary" onMenuClick={() => setMobileOpen(true)} />
        <div className="page-body">

          <div className="dash-header">
            <div className="dash-greeting">AI Powered</div>
            <div className="dash-name">🧠 Smart Summary</div>
            <div className="dash-meta">AI analysis of your academic status</div>
          </div>

          {/* Alerts Section */}
          <div style={{ marginBottom: 28 }}>
            <div className="section-header">
              <div>
                <div className="section-title">📢 Active Alerts</div>
                <div className="section-subtitle">Auto-detected issues requiring your attention</div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={fetchAlerts}>🔄 Refresh</button>
            </div>

            {alertsLoading ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text3)' }}>Scanning your data...</div>
            ) : alerts.length === 0 ? (
              <div className="alert-banner low">
                <span style={{ fontSize: 20 }}>✅</span>
                <div>
                  <div style={{ fontWeight: 700 }}>All Clear!</div>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>No issues detected in your academic profile</div>
                </div>
              </div>
            ) : (
              alerts.map((alert, i) => (
                <div key={i} className={`alert-banner ${alert.severity}`}>
                  <span style={{ fontSize: 20 }}>{alertIcon[alert.type] || '⚠️'}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>{alert.message}</div>
                    <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>{severityLabel[alert.severity]}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* AI Summary Section */}
          <div className="summary-panel">
            <div className="summary-header">
              <div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>🤖 AI Full Analysis</div>
                <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>
                  {generatedAt ? `Generated ${new Date(generatedAt).toLocaleString()}` : 'Click Analyze to get your personalized report'}
                </div>
              </div>
              <button className="btn btn-primary" onClick={generateSummary} disabled={loading}>
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></span>
                    Analyzing...
                  </span>
                ) : '✨ Analyze Now'}
              </button>
            </div>

            {!summary && !loading && (
              <div style={{ padding: '48px 24px', textAlign: 'center' }}>
                <div style={{ fontSize: 64, marginBottom: 16, opacity: 0.6 }}>🧠</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--text2)' }}>Ready to Analyze</div>
                <div style={{ fontSize: 14, color: 'var(--text3)', maxWidth: 360, margin: '0 auto', lineHeight: 1.7 }}>
                  Click <strong style={{ color: 'var(--text)' }}>Analyze Now</strong> to get a personalized AI report on your attendance, marks, assignments, and more.
                </div>
              </div>
            )}

            {loading && (
              <div style={{ padding: '48px 24px', textAlign: 'center' }}>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 16 }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{
                      width: 12, height: 12, borderRadius: '50%',
                      background: 'var(--purple2)',
                      animation: `pulse 1.2s ease ${i * 0.2}s infinite`
                    }} />
                  ))}
                </div>
                <div style={{ color: 'var(--text3)', fontSize: 14 }}>AI is analyzing your academic data...</div>
              </div>
            )}

            {summary && (
              <div className="summary-content">{summary}</div>
            )}
          </div>

          {/* Data Breakdown */}
          {data && (
            <div style={{ marginTop: 24 }}>
              <div className="section-title" style={{ marginBottom: 16 }}>📊 Data Used for Analysis</div>
              <div className="grid-3" style={{ gap: 16 }}>
                <div className="card card-sm">
                  <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Academic</div>
                  <div style={{ fontSize: 22, fontWeight: 800 }}>{data.totalSubjects || 0}</div>
                  <div style={{ fontSize: 13, color: 'var(--text3)' }}>Enrolled Subjects</div>
                </div>
                <div className="card card-sm">
                  <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Low Attendance</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: data.lowAttendanceSubjects?.length > 0 ? 'var(--red)' : 'var(--green)' }}>
                    {data.lowAttendanceSubjects?.length || 0}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text3)' }}>Subjects Below 75%</div>
                </div>
                <div className="card card-sm">
                  <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Assignments</div>
                  <div style={{ fontSize: 22, fontWeight: 800 }}>{data.recentAssignments?.length || 0}</div>
                  <div style={{ fontSize: 13, color: 'var(--text3)' }}>Recent Assignments</div>
                </div>
              </div>

              {data.lowAttendanceSubjects?.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: 'var(--red)' }}>⚠️ Low Attendance Subjects</div>
                  {data.lowAttendanceSubjects.map((s, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: 8, marginBottom: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{s.subject}</span>
                      <span style={{ fontSize: 13, fontWeight: 800, color: s.percentage < 60 ? 'var(--red)' : 'var(--yellow)' }}>{s.percentage}%</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <style>{`
            @keyframes spin { to { transform: rotate(360deg); } }
            @keyframes pulse { 0%,100% { transform: scale(1); opacity: 0.5; } 50% { transform: scale(1.4); opacity: 1; } }
          `}</style>
        </div>
      </div>
    </div>
  );
}