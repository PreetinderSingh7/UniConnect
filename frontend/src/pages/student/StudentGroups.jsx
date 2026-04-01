import { useState, useEffect, useRef } from 'react';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';

export default function StudentGroups() {
  const { user } = useAuth();
  const [classrooms, setClassrooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [search, setSearch] = useState('');
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [imgUploading, setImgUploading] = useState(false);
  const endRef = useRef(null);
  const fileRef = useRef();
  const pollRef = useRef();

  useEffect(() => { fetchClassrooms(); }, []);

  useEffect(() => {
    if (selected) {
      fetchMessages();
      clearInterval(pollRef.current);
      pollRef.current = setInterval(fetchMessages, 4000);
    }
    return () => clearInterval(pollRef.current);
  }, [selected]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const fetchClassrooms = async () => {
    try {
      const { data } = await api.get('/student/classrooms');
      setClassrooms(data);
      const s = [...new Set(data.map(c => c.session).filter(Boolean))].sort().reverse();
      setSessions(s);
      if (s.length) setActiveSession(s[0]);
    } catch {}
  };

  const fetchMessages = async () => {
    if (!selected) return;
    try {
      const { data } = await api.get(`/classroom/${selected._id}/messages`);
      setMessages(data);
    } catch {}
  };

  const sendMessage = async (content = newMsg, imageData = '', imageType = '') => {
    if (!content.trim() && !imageData) return;
    try {
      await api.post(`/classroom/${selected._id}/messages`, { content, imageData, imageType, type: imageData ? 'image' : 'text' });
      setNewMsg('');
      fetchMessages();
    } catch {}
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return alert('Max 5MB');
    setImgUploading(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      await sendMessage('', ev.target.result, file.type);
      setImgUploading(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Filter by session, then by student's own section (section-aware)
  const sessionClassrooms = classrooms.filter(c => c.session === activeSession);
  const sectionClassrooms = sessionClassrooms.filter(c => !c.section || c.section === user?.section);
  const filtered = sectionClassrooms.filter(c =>
    c.subject?.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.teacher?.name?.toLowerCase().includes(search.toLowerCase())
  );

  // Group by section for display
  const groupedBySection = filtered.reduce((acc, c) => {
    const sec = c.section || 'A';
    if (!acc[sec]) acc[sec] = [];
    acc[sec].push(c);
    return acc;
  }, {});

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div style={{ display: 'flex', height: 'calc(100vh - 64px)', overflow: 'hidden' }}>

          {/* Left panel — group list */}
          <div style={{ width: 300, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--bg2)', flexShrink: 0 }}>
            <div style={{ padding: '16px 14px 8px' }}>
              <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 12 }}>💬 My Groups</div>

              {/* Session tabs */}
              {sessions.length > 1 && (
                <div style={{ display: 'flex', gap: 5, marginBottom: 10, overflowX: 'auto' }}>
                  {sessions.map(s => (
                    <button key={s} onClick={() => { setActiveSession(s); setSelected(null); }}
                      style={{ padding: '5px 11px', borderRadius: 20, fontSize: 11, fontWeight: 700, border: 'none', cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'Inter,sans-serif', transition: 'all 0.2s', background: activeSession === s ? 'var(--grad)' : 'var(--glass)', color: activeSession === s ? '#fff' : 'var(--text3)' }}>
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <input className="form-input" style={{ fontSize: 13, padding: '8px 12px' }} placeholder="🔍 Search groups..." value={search} onChange={e => setSearch(e.target.value)} />

              {/* Section info badge */}
              {user?.section && (
                <div style={{ marginTop: 8, padding: '6px 10px', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 8, fontSize: 12, color: 'var(--purple2)', fontWeight: 600 }}>
                  📌 Your Section: <strong>{user.section}</strong>
                </div>
              )}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 8px' }}>
              {Object.entries(groupedBySection).length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>
                  No groups for {activeSession || 'this session'}
                </div>
              ) : Object.entries(groupedBySection).map(([sec, rooms]) => (
                <div key={sec}>
                  <div style={{ padding: '8px 6px 4px', fontSize: 11, fontWeight: 700, color: 'var(--purple2)', letterSpacing: 0.5, textTransform: 'uppercase' }}>Section {sec}</div>
                  {rooms.map(c => (
                    <div key={c._id} onClick={() => setSelected(c)}
                      style={{ padding: '11px 10px', borderRadius: 10, cursor: 'pointer', marginBottom: 3, background: selected?._id === c._id ? 'linear-gradient(135deg,rgba(59,130,246,0.2),rgba(6,182,212,0.12))' : 'transparent', border: selected?._id === c._id ? '1px solid rgba(59,130,246,0.3)' : '1px solid transparent', transition: 'all 0.15s' }}
                      onMouseEnter={e => { if (selected?._id !== c._id) e.currentTarget.style.background = 'var(--glass)'; }}
                      onMouseLeave={e => { if (selected?._id !== c._id) e.currentTarget.style.background = 'transparent'; }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--grad2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>📖</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.subject?.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text3)' }}>{c.teacher?.name || 'No teacher'} · Y{c.year}§{c.section}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Chat area */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {!selected ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: 'var(--text3)' }}>
                <span style={{ fontSize: 52 }}>💬</span>
                <p style={{ fontSize: 17, fontWeight: 700, color: 'var(--text2)' }}>Select a group</p>
                <p style={{ fontSize: 13 }}>Your Section {user?.section} groups are listed on the left</p>
              </div>
            ) : (
              <>
                <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg2)', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--grad2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>📖</div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15 }}>{selected.subject?.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                      {selected.teacher?.name || 'No teacher'} · Year {selected.year} · Section {selected.section} · {selected.students?.length || 0} students
                    </div>
                  </div>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {messages.length === 0 && (
                    <div className="empty-state"><div className="empty-state-icon">💬</div><h3>No messages yet</h3><p>Be the first to say something!</p></div>
                  )}
                  {messages.map(m => {
                    const isOwn = String(m.sender?._id) === String(user?.id || user?._id);
                    return (
                      <div key={m._id || m.timestamp} className={`chat-message ${isOwn ? 'own' : ''}`}>
                        <div className="msg-avatar" style={{ overflow: 'hidden' }}>
                          {m.sender?.avatar ? <img src={m.sender.avatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : m.sender?.name?.charAt(0)}
                        </div>
                        <div className="msg-bubble">
                          <div className="msg-sender">
                            {m.sender?.name}
                            <span className={`badge ${m.sender?.role === 'teacher' ? 'badge-cyan' : 'badge-purple'}`} style={{ fontSize: 9 }}>{m.sender?.role}</span>
                          </div>
                          {m.imageData ? (
                            <img src={m.imageData} alt="shared" style={{ maxWidth: '100%', maxHeight: 280, borderRadius: 8, marginTop: 4, cursor: 'pointer' }} onClick={() => window.open(m.imageData, '_blank')} />
                          ) : m.content}
                          <div className="msg-time">{new Date(m.createdAt || m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={endRef} />
                </div>

                <div className="chat-input-bar">
                  <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                  <button onClick={() => fileRef.current.click()} className="btn btn-secondary btn-sm" style={{ height: 44, padding: '0 14px', flexShrink: 0 }} disabled={imgUploading}>
                    {imgUploading ? '⏳' : '📷'}
                  </button>
                  <input
                    className="chat-input"
                    value={newMsg}
                    onChange={e => setNewMsg(e.target.value)}
                    placeholder="Type a message..."
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                  />
                  <button onClick={() => sendMessage()} className="chat-send-btn" disabled={!newMsg.trim()}>➤</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}