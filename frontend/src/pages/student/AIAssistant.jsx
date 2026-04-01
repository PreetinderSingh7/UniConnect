import { useState, useRef, useEffect } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import '../../styles/dashboard.css';

const QUICK = [
  'Analyze my resume skills',
  'How to prepare for interviews?',
  'Tips for improving attendance',
  'Best resources for placements',
  'How to write a good resume?',
  'What skills are in demand?',
];

export default function AIAssistant() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    { role: 'model', content: `Hi ${user?.name?.split(' ')[0]}! 🤖 I'm your AI academic assistant. I can help you with:\n\n📄 **Resume Analysis** - Paste your resume for feedback\n💼 **Job Description Analysis** - Paste any JD for insights\n🎯 **Placement Prep** - Interview tips & resources\n📚 **Academic Guidance** - Study tips & strategies\n\nWhat would you like help with today?` }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('chat');
  const [resumeText, setResumeText] = useState('');
  const [jdText, setJdText] = useState('');
  const [analysisResult, setAnalysisResult] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = async (msg = input) => {
    if (!msg.trim() || loading) return;
    const userMsg = { role: 'user', content: msg };
    setMessages(p => [...p, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const history = messages.map(m => ({ role: m.role === 'model' ? 'model' : 'user', content: m.content }));
      const { data } = await api.post('/ai/chat', { message: msg, history });
      setMessages(p => [...p, { role: 'model', content: data.reply }]);
    } catch (e) {
      setMessages(p => [...p, { role: 'model', content: '⚠️ Sorry, I encountered an error. Please check your Gemini API key and try again.' }]);
    } finally { setLoading(false); }
  };

  const analyzeResume = async () => {
    if (!resumeText.trim()) return;
    setAnalyzing(true); setAnalysisResult('');
    try { const { data } = await api.post('/ai/resume', { resumeText }); setAnalysisResult(data.analysis); }
    catch (e) { setAnalysisResult('Error analyzing resume. Please try again.'); }
    finally { setAnalyzing(false); }
  };

  const analyzeJD = async () => {
    if (!jdText.trim()) return;
    setAnalyzing(true); setAnalysisResult('');
    try { const { data } = await api.post('/ai/jobdesc', { jobDescription: jdText }); setAnalysisResult(data.summary); }
    catch (e) { setAnalysisResult('Error analyzing job description. Please try again.'); }
    finally { setAnalyzing(false); }
  };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body" style={{ padding: '20px 24px 0', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)' }}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg, #7c3aed, #06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>🤖</div>
              <div><div style={{ fontSize: 20, fontWeight: 800 }}>AI Academic Assistant</div><div style={{ fontSize: 12, color: 'var(--cyan)' }}>Powered by Gemini AI</div></div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {[['chat', '💬 Chat'], ['resume', '📄 Resume'], ['jd', '💼 Job Desc']].map(([t, l]) => (
                <button key={t} onClick={() => setTab(t)} className={`btn ${tab === t ? 'btn-primary' : 'btn-secondary'} btn-sm`}>{l}</button>
              ))}
            </div>
          </div>

          {tab === 'chat' && (
            <div className="card" style={{ padding: 0, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div className="ai-messages" style={{ flex: 1 }}>
                {messages.map((m, i) => (
                  <div key={i} className={`ai-bubble ${m.role === 'user' ? 'user' : ''}`}>
                    <div className={`ai-avatar ${m.role === 'model' ? 'bot' : 'user'}`}>{m.role === 'model' ? '🤖' : '👤'}</div>
                    <div className="ai-content">{m.content}</div>
                  </div>
                ))}
                {loading && (
                  <div className="ai-bubble">
                    <div className="ai-avatar bot">🤖</div>
                    <div className="ai-content"><div className="ai-typing"><span/><span/><span/></div></div>
                  </div>
                )}
                <div ref={endRef} />
              </div>
              <div className="quick-actions">
                {QUICK.map(q => <button key={q} className="quick-action-btn" onClick={() => sendMessage(q)}>{q}</button>)}
              </div>
              <div className="ai-input-bar">
                <textarea className="ai-textarea" rows={2} value={input} onChange={e => setInput(e.target.value)} placeholder="Ask me anything about academics, placements, or paste your resume/JD..." onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} />
                <button className="ai-send-btn" onClick={() => sendMessage()} disabled={loading || !input.trim()}>Send ➤</button>
              </div>
            </div>
          )}

          {tab === 'resume' && (
            <div className="card" style={{ flex: 1, overflow: 'auto' }}>
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>📄 Resume Analyzer</div>
              <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 16 }}>Paste your resume text below for AI-powered feedback and improvement suggestions.</p>
              <textarea className="form-textarea" rows={10} value={resumeText} onChange={e => setResumeText(e.target.value)} placeholder="Paste your resume content here..." style={{ marginBottom: 16 }} />
              <button className="btn btn-primary" onClick={analyzeResume} disabled={analyzing || !resumeText.trim()} style={{ marginBottom: 20 }}>
                {analyzing ? '⏳ Analyzing...' : '🔍 Analyze Resume'}
              </button>
              {analysisResult && (
                <div style={{ background: 'var(--glass)', border: '1px solid var(--border2)', borderRadius: 'var(--radius2)', padding: 20, whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.7, color: 'var(--text2)' }}>
                  {analysisResult}
                </div>
              )}
            </div>
          )}

          {tab === 'jd' && (
            <div className="card" style={{ flex: 1, overflow: 'auto' }}>
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>💼 Job Description Analyzer</div>
              <p style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 16 }}>Paste a job description to get a structured summary, required skills, and interview tips.</p>
              <textarea className="form-textarea" rows={10} value={jdText} onChange={e => setJdText(e.target.value)} placeholder="Paste job description here..." style={{ marginBottom: 16 }} />
              <button className="btn btn-primary" onClick={analyzeJD} disabled={analyzing || !jdText.trim()} style={{ marginBottom: 20 }}>
                {analyzing ? '⏳ Analyzing...' : '🔍 Analyze Job Description'}
              </button>
              {analysisResult && (
                <div style={{ background: 'var(--glass)', border: '1px solid var(--border2)', borderRadius: 'var(--radius2)', padding: 20, whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.7, color: 'var(--text2)' }}>
                  {analysisResult}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}