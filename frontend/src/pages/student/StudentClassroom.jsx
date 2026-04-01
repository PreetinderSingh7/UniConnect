// import { useState, useEffect, useRef } from 'react';
// import { useParams } from 'react-router-dom';
// import api from '../../utils/api';
// import Sidebar from '../../components/Sidebar';
// import Navbar from '../../components/Navbar';
// import { useAuth } from '../../context/AuthContext';
// import '../../styles/dashboard.css';
// const fileRef = useRef();

// export default function StudentClassroom() {
//   const { id } = useParams();
//   const { user } = useAuth();
//   const [classroom, setClassroom] = useState(null);
//   const [messages, setMessages] = useState([]);
//   const [assignments, setAssignments] = useState([]);
//   const [newMsg, setNewMsg] = useState('');
//   const [tab, setTab] = useState('chat');
//   const [mobileOpen, setMobileOpen] = useState(false);
//   const messagesEndRef = useRef(null);
// const [imgUploading, setImgUploading] = useState(false);


//   useEffect(() => {
//     fetchClassroom();
//     fetchMessages();
//     fetchAssignments();
//     const interval = setInterval(fetchMessages, 5000);
//     return () => clearInterval(interval);
//   }, [id]);

//   useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

//   const fetchClassroom = async () => { try { const { data } = await api.get(`/classroom/${id}/details`); setClassroom(data); } catch {} };
//   const fetchMessages = async () => { try { const { data } = await api.get(`/classroom/${id}/messages`); setMessages(data); } catch {} };
//   const fetchAssignments = async () => { try { const { data } = await api.get(`/classroom/${id}/assignments`); setAssignments(data); } catch {} };

//   const sendMessage = async (e) => {
//     e.preventDefault();
//     if (!newMsg.trim()) return;
//     try { await api.post(`/classroom/${id}/messages`, { content: newMsg }); setNewMsg(''); fetchMessages(); }
//     catch {}
//   };

//   return (
//     <div className="page-layout">
//       <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
//       <div className="main-content">
//         <Navbar setMobileOpen={setMobileOpen} />
//         <div className="page-body" style={{ padding: '20px 24px 0' }}>
//           {classroom && (
//             <div style={{ marginBottom: 20 }}>
//               <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
//                 <h1 style={{ fontSize: 22, fontWeight: 800 }}>{classroom.subject?.name}</h1>
//                 <span className="badge badge-purple">Year {classroom.year}</span>
//                 <span className="badge badge-cyan">{classroom.subject?.code}</span>
//               </div>
//               <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>👨‍🏫 {classroom.teacher?.name || 'No teacher'} • {classroom.students?.length} students</p>
//             </div>
//           )}

//           <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
//             {['chat', 'assignments'].map(t => (
//               <button key={t} onClick={() => setTab(t)} className={`btn ${tab === t ? 'btn-primary' : 'btn-secondary'} btn-sm`}>
//                 {t === 'chat' ? '💬 Chat' : '📝 Assignments'}
//               </button>
//             ))}
//           </div>

//           {tab === 'chat' && (
//             <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
//               <div className="chat-container">
//                 <div className="chat-messages">
//                   {messages.length === 0 && <div className="empty-state"><div className="empty-state-icon">💬</div><h3>No messages yet</h3></div>}
//                   {messages.map(m => (
//                     <div key={m._id} className={`chat-message ${m.sender?._id === user?.id ? 'own' : ''}`}>
//                       <div className="msg-avatar">{m.sender?.name?.charAt(0)}</div>
//                       <div className="msg-bubble">
//                         <div className="msg-sender">{m.sender?.name} <span className="badge badge-purple" style={{ fontSize: 9 }}>{m.sender?.role}</span></div>
//                         {m.content}
//                         <div className="msg-time">{new Date(m.createdAt).toLocaleTimeString()}</div>
//                       </div>
//                     </div>
//                   ))}
//                   <div ref={messagesEndRef} />
//                 </div>
//                 <form onSubmit={sendMessage} className="chat-input-bar">
//                   <input className="chat-input" value={newMsg} onChange={e => setNewMsg(e.target.value)} placeholder="Type a message..." />
//                   <button type="submit" className="chat-send-btn">➤</button>
//                 </form>
//               </div>
//             </div>
//           )}

//           {tab === 'assignments' && (
//             <div>
//               {assignments.length === 0 ? (
//                 <div className="empty-state"><div className="empty-state-icon">📝</div><h3>No assignments yet</h3></div>
//               ) : (
//                 <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
//                   {assignments.map(a => (
//                     <div key={a._id} className="card">
//                       <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
//                         <div>
//                           <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{a.title}</div>
//                           <div style={{ fontSize: 14, color: 'var(--text3)', lineHeight: 1.6 }}>{a.description}</div>
//                         </div>
//                         <div style={{ textAlign: 'right', flexShrink: 0 }}>
//                           <div style={{ fontSize: 12, color: 'var(--text3)' }}>Due Date</div>
//                           <div style={{ fontWeight: 700, color: new Date(a.dueDate) < new Date() ? 'var(--red)' : 'var(--green)' }}>
//                             {new Date(a.dueDate).toLocaleDateString()}
//                           </div>
//                           <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>Max: {a.maxMarks} marks</div>
//                         </div>
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               )}
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }


import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import '../../styles/dashboard.css';

export default function StudentClassroom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [classroom, setClassroom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [tab, setTab] = useState('chat');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [imgUploading, setImgUploading] = useState(false);

  const endRef = useRef(null);
  const fileRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchClassroom();
    fetchAssignments();
  }, [id]);

  useEffect(() => {
    if (tab === 'chat') {
      fetchMessages();
      clearInterval(pollRef.current);
      pollRef.current = setInterval(fetchMessages, 4000);
    } else {
      clearInterval(pollRef.current);
    }
    return () => clearInterval(pollRef.current);
  }, [tab, id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchClassroom = async () => {
    try {
      const { data } = await api.get(`/classroom/${id}/details`);
      setClassroom(data);
    } catch (e) {
      toast.error('Failed to load classroom');
    }
  };

  const fetchMessages = async () => {
    try {
      const { data } = await api.get(`/classroom/${id}/messages`);
      setMessages(data);
    } catch {}
  };

  const fetchAssignments = async () => {
    try {
      const { data } = await api.get(`/classroom/${id}/assignments`);
      setAssignments(data);
    } catch {}
  };

  const sendMessage = async (content = newMsg, imageData = '', imageType = '') => {
    if (!content.trim() && !imageData) return;
    const type = imageData ? 'image' : 'text';
    try {
      await api.post(`/classroom/${id}/messages`, {
        content: imageData ? '' : content,
        imageData,
        imageType,
        type,
      });
      setNewMsg('');
      fetchMessages();
    } catch {
      toast.error('Failed to send message');
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }
    setImgUploading(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      await sendMessage('', ev.target.result, file.type);
      setImgUploading(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (!classroom) {
    return (
      <div className="page-layout">
        <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
        <div className="main-content">
          <Navbar setMobileOpen={setMobileOpen} />
          <div className="page-body">
            <div className="empty-state">
              <div className="empty-state-icon">⏳</div>
              <h3>Loading classroom...</h3>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />

        <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)', overflow: 'hidden' }}>

          {/* Header */}
          <div style={{
            padding: '16px 24px', borderBottom: '1px solid var(--border)',
            background: 'var(--bg2)', display: 'flex', alignItems: 'center',
            gap: 16, flexWrap: 'wrap', flexShrink: 0
          }}>
            <button
              onClick={() => navigate('/student')}
              style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 20, padding: 4, lineHeight: 1 }}
            >←</button>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'linear-gradient(135deg,#7c3aed,#06b6d4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0
            }}>📖</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{classroom.subject?.name || classroom.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                {classroom.teacher?.name || 'No teacher assigned'} • {classroom.students?.length || 0} students • {classroom.session}
              </div>
            </div>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                { key: 'chat', label: '💬 Chat' },
                { key: 'assignments', label: '📝 Assignments' },
                { key: 'info', label: 'ℹ️ Info' },
              ].map(t => (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`btn btn-sm ${tab === t.key ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Tab */}
          {tab === 'chat' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              {/* Messages */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {messages.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">💬</div>
                    <h3>No messages yet</h3>
                    <p style={{ color: 'var(--text3)', fontSize: 14 }}>Start the conversation! Ask your teacher a question 📚</p>
                  </div>
                ) : messages.map(m => {
                  const isOwn = String(m.sender?._id) === String(user?.id) || String(m.sender?._id) === String(user?._id);
                  return (
                    <div key={m._id} className={`chat-message ${isOwn ? 'own' : ''}`}>
                      <div className="msg-avatar" style={{ overflow: 'hidden', flexShrink: 0 }}>
                        {m.sender?.avatar
                          ? <img src={m.sender.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                          : m.sender?.name?.charAt(0)?.toUpperCase()
                        }
                      </div>
                      <div className="msg-bubble">
                        <div className="msg-sender">
                          {m.sender?.name}
                          <span
                            className={`badge ${m.sender?.role === 'teacher' ? 'badge-cyan' : 'badge-purple'}`}
                            style={{ fontSize: 9, marginLeft: 6 }}
                          >
                            {m.sender?.role}
                          </span>
                          {m.type === 'announcement' && (
                            <span className="badge badge-yellow" style={{ fontSize: 9, marginLeft: 4 }}>📣 Announcement</span>
                          )}
                        </div>

                        {m.imageData ? (
                          <div style={{ marginTop: 6 }}>
                            <img
                              src={m.imageData}
                              alt="shared image"
                              style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 10, cursor: 'pointer', display: 'block', border: '1px solid var(--border)' }}
                              onClick={() => window.open(m.imageData, '_blank')}
                            />
                            <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>🖼️ Click to open full size</div>
                          </div>
                        ) : (
                          <div style={{ marginTop: 4, lineHeight: 1.5 }}>{m.content}</div>
                        )}

                        <div className="msg-time">
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              {/* Input Bar */}
              <div style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: 'var(--bg2)',
                flexShrink: 0,
              }}>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleImageUpload}
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="btn btn-secondary btn-sm"
                  style={{ height: 44, padding: '0 14px', flexShrink: 0 }}
                  disabled={imgUploading}
                  title="Send image"
                >
                  {imgUploading ? '⏳' : '📷'}
                </button>
                <input
                  className="chat-input"
                  value={newMsg}
                  onChange={e => setNewMsg(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type a message... (Enter to send)"
                  style={{ flex: 1 }}
                />
                <button
                  onClick={() => sendMessage()}
                  className="chat-send-btn"
                  disabled={!newMsg.trim() && !imgUploading}
                >
                  ➤
                </button>
              </div>
            </div>
          )}

          {/* Assignments Tab */}
          {tab === 'assignments' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              {assignments.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📝</div>
                  <h3>No assignments yet</h3>
                  <p style={{ color: 'var(--text3)', fontSize: 14 }}>Your teacher hasn't posted any assignments yet</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {assignments.map(a => {
                    const due = a.dueDate ? new Date(a.dueDate) : null;
                    const overdue = due && due < new Date();
                    return (
                      <div key={a._id} className="card" style={{ padding: 20, borderLeft: `4px solid ${overdue ? 'var(--red, #ef4444)' : 'var(--purple)'}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                          <div style={{ fontSize: 17, fontWeight: 800 }}>{a.title}</div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            {overdue
                              ? <span className="badge badge-red">⚠️ Overdue</span>
                              : <span className="badge badge-green">📅 Active</span>
                            }
                            {a.maxMarks && <span className="badge badge-purple">{a.maxMarks} marks</span>}
                          </div>
                        </div>
                        <p style={{ fontSize: 14, color: 'var(--text3)', lineHeight: 1.6, marginBottom: 12 }}>{a.description}</p>
                        {due && (
                          <div style={{ fontSize: 13, color: overdue ? '#ef4444' : 'var(--cyan)', fontWeight: 600 }}>
                            📅 Due: {due.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Info Tab */}
          {tab === 'info' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 16 }}>
                {[
                  ['📚 Subject', classroom.subject?.name || '—'],
                  ['🔖 Subject Code', classroom.subject?.code || '—'],
                  ['👨‍🏫 Teacher', classroom.teacher?.name || 'Not assigned'],
                  ['✉️ Teacher Email', classroom.teacher?.email || '—'],
                  ['🎓 Year', `Year ${classroom.year}`],
                  ['📅 Session', classroom.session || '—'],
                  ['🏢 Department', classroom.department || 'All departments'],
                  ['👥 Students', `${classroom.students?.length || 0} enrolled`],
                ].map(([label, value]) => (
                  <div key={label} className="card" style={{ padding: 18 }}>
                    <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 6, fontWeight: 600 }}>{label}</div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}