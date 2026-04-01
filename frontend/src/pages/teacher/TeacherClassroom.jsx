// import { useState, useEffect, useRef } from 'react';
// import { useParams } from 'react-router-dom';
// import api from '../../utils/api';
// import Sidebar from '../../components/Sidebar';
// import Navbar from '../../components/Navbar';
// import { useAuth } from '../../context/AuthContext';
// // import Marks from './TeacherMarks';
// import '../../styles/dashboard.css';

// export default function TeacherClassroom() {
//   const { id } = useParams();
//   const { user } = useAuth();
//   const [classroom, setClassroom] = useState(null);
//   const [messages, setMessages] = useState([]);
//   const [newMsg, setNewMsg] = useState('');
//   const [tab, setTab] = useState('chat');
//   const [mobileOpen, setMobileOpen] = useState(false);
//   const [marksData, setMarksData] = useState({ students: [], marks: [] });
//   const [editingMarks, setEditingMarks] = useState({});
//   const endRef = useRef(null);

//   useEffect(() => {
//     fetchClassroom(); fetchMessages();
//     const interval = setInterval(fetchMessages, 5000);
//     return () => clearInterval(interval);
//   }, [id]);

//   useEffect(() => { if (tab === 'marks') fetchMarks(); }, [tab]);
//   useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

//   const fetchClassroom = async () => { try { const { data } = await api.get(`/classroom/${id}/details`); setClassroom(data); } catch {} };
//   const fetchMessages = async () => { try { const { data } = await api.get(`/classroom/${id}/messages`); setMessages(data); } catch {} };
//   const fetchMarks = async () => { try { const { data } = await api.get(`/marks/classroom/${id}`); setMarksData(data); } catch {} };

//   const sendMessage = async (e) => {
//     e.preventDefault();
//     if (!newMsg.trim()) return;
//     try { await api.post(`/classroom/${id}/messages`, { content: newMsg }); setNewMsg(''); fetchMessages(); } catch {}
//   };

//   const saveMark = async (studentId) => {
//     const m = editingMarks[studentId] || {};
//     try {
//       await api.post('/marks/update', { classroomId: id, studentId, st1: m.st1 || 0, st2: m.st2 || 0, st3: m.st3 || 0, endTerm: m.endTerm || 0, session: classroom?.session });
//       alert('Marks saved!');
//       fetchMarks();
//     } catch {}
//   };

//   return (
//     <div className="page-layout">
//       <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
//       <div className="main-content">
//         <Navbar setMobileOpen={setMobileOpen} />
//         <div className="page-body" style={{ padding: '20px 24px 0', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)' }}>
//           {classroom && (
//             <div style={{ marginBottom: 16 }}>
//               <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
//                 <h1 style={{ fontSize: 22, fontWeight: 800 }}>{classroom.subject?.name}</h1>
//                 <span className="badge badge-purple">Year {classroom.year}</span>
//                 <span className="badge badge-green">{classroom.students?.length} Students</span>
//               </div>
//               <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>{classroom.name}</p>
//             </div>
//           )}
//           <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
//             {[['chat', '💬 Chat'], ['marks', '📊 Marks']].map(([t, l]) => (
//               <button key={t} onClick={() => setTab(t)} className={`btn ${tab === t ? 'btn-primary' : 'btn-secondary'} btn-sm`}>{l}</button>
//             ))}
//           </div>

//           {tab === 'chat' && (
//             <div className="card" style={{ padding: 0, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
//               <div className="chat-container">
//                 <div className="chat-messages">
//                   {messages.map(m => (
//                     <div key={m._id} className={`chat-message ${m.sender?._id === user?.id ? 'own' : ''}`}>
//                       <div className="msg-avatar">{m.sender?.name?.charAt(0)}</div>
//                       <div className="msg-bubble">
//                         <div className="msg-sender">{m.sender?.name}</div>
//                         {m.content}
//                         <div className="msg-time">{new Date(m.createdAt).toLocaleTimeString()}</div>
//                       </div>
//                     </div>
//                   ))}
//                   <div ref={endRef} />
//                 </div>
//                 <form onSubmit={sendMessage} className="chat-input-bar">
//                   <input className="chat-input" value={newMsg} onChange={e => setNewMsg(e.target.value)} placeholder="Send announcement or message..." />
//                   <button type="submit" className="chat-send-btn">➤</button>
//                 </form>
//               </div>
//             </div>
//           )}

//           {tab === 'marks' && (
//             <div className="card" style={{ flex: 1, overflow: 'auto' }}>
//               <div className="section-title" style={{ marginBottom: 20 }}>📊 Student Marks</div>
//               {!classroom?.students?.length ? (
//                 <div className="empty-state"><div className="empty-state-icon">📊</div><h3>No students enrolled</h3></div>
//               ) : (
//                 <div className="table-wrapper">
//                   <table className="data-table">
//                     <thead><tr><th>Student</th><th>ST1</th><th>ST2</th><th>ST3</th><th>End Term</th><th>Action</th></tr></thead>
//                     <tbody>
//                       {classroom.students.map(s => {
//                         const existing = marksData.marks?.find(m => m.student?._id === s._id || m.student === s._id);
//                         const em = editingMarks[s._id] || {};
//                         const mk = (k) => em[k] !== undefined ? em[k] : (existing?.[k] ?? '');
//                         return (
//                           <tr key={s._id}>
//                             <td><strong style={{ color: 'var(--text)' }}>{s.name}</strong><br/><small style={{ color: 'var(--text3)' }}>{s.rollNumber}</small></td>
//                             {['st1', 'st2', 'st3', 'endTerm'].map(k => (
//                               <td key={k}>
//                                 <input type="number" min="0" max="100" value={mk(k)} onChange={e => setEditingMarks(p => ({ ...p, [s._id]: { ...p[s._id], [k]: Number(e.target.value) } }))} className="form-input" style={{ width: 70, padding: '6px 8px', fontSize: 13 }} />
//                               </td>
//                             ))}
//                             <td><button className="btn btn-success btn-sm" onClick={() => saveMark(s._id)}>💾 Save</button></td>
//                           </tr>
//                         );
//                       })}
//                     </tbody>
//                   </table>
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

export default function TeacherClassroom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [classroom, setClassroom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [marks, setMarks] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [msgType, setMsgType] = useState('text');
  const [tab, setTab] = useState('chat');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [imgUploading, setImgUploading] = useState(false);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ title: '', description: '', dueDate: '', maxMarks: '' });
  const [editAssignId, setEditAssignId] = useState(null);

  const [marksData, setMarksData] = useState({});
  const [marksSaved, setMarksSaved] = useState(false);

  const endRef = useRef(null);
  const fileRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchClassroom();
    fetchAssignments();
    fetchMarks();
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
    } catch {
      toast.error('Failed to load classroom');
    }
  };

  const fetchMessages = async () => {
    try {
      const { data } = await api.get(`/classroom/${id}/messages`);
      setMessages(Array.isArray(data) ? data : []);
    } catch {}
  };

  const fetchAssignments = async () => {
    try {
      const { data } = await api.get(`/classroom/${id}/assignments`);
      setAssignments(Array.isArray(data) ? data : []);
    } catch {}
  };

  // ✅ FIX: guard against non-array API response (e.g. { marks: [...] } or error object)
  const fetchMarks = async () => {
    try {
      const { data } = await api.get(`/marks/classroom/${id}`);
      const list = Array.isArray(data) ? data : Array.isArray(data?.marks) ? data.marks : [];
      setMarks(list);
      const init = {};
      list.forEach(m => {
        init[String(m.student?._id)] = {
          st1: m.st1 ?? '', st2: m.st2 ?? '', st3: m.st3 ?? '', endTerm: m.endTerm ?? ''
        };
      });
      setMarksData(init);
    } catch {
      setMarks([]);
      setMarksData({});
    }
  };

  const sendMessage = async (content = newMsg, imageData = '', imageType = '') => {
    if (!content.trim() && !imageData) return;
    const type = imageData ? 'image' : msgType;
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

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editAssignId) {
        await api.put(`/teacher/assignments/${editAssignId}`, { ...assignForm, classroom: id });
        toast.success('Assignment updated!');
      } else {
        await api.post('/teacher/assignments', { ...assignForm, classroom: id });
        toast.success('Assignment posted!');
      }
      setShowAssignModal(false);
      setAssignForm({ title: '', description: '', dueDate: '', maxMarks: '' });
      setEditAssignId(null);
      fetchAssignments();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed');
    }
  };

  const handleDeleteAssign = async (aId) => {
    if (!confirm('Delete this assignment?')) return;
    try {
      await api.delete(`/teacher/assignments/${aId}`);
      toast.success('Deleted');
      fetchAssignments();
    } catch {}
  };

  const handleMarkInput = (studentId, field, value) => {
    setMarksData(prev => ({
      ...prev,
      [String(studentId)]: { ...prev[String(studentId)], [field]: value }
    }));
    setMarksSaved(false);
  };

  const saveMarks = async () => {
    try {
      for (const [studentId, scores] of Object.entries(marksData)) {
        await api.post('/marks/update', {
          classroom: id,
          student: studentId,
          st1: Number(scores.st1) || 0,
          st2: Number(scores.st2) || 0,
          st3: Number(scores.st3) || 0,
          endTerm: Number(scores.endTerm) || 0,
        });
      }
      toast.success('Marks saved!');
      setMarksSaved(true);
      fetchMarks();
    } catch {
      toast.error('Failed to save marks');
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
            gap: 16, flexWrap: 'wrap', flexShrink: 0,
          }}>
            <button
              onClick={() => navigate('/teacher')}
              style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 20, padding: 4, lineHeight: 1 }}
            >←</button>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'linear-gradient(135deg,#7c3aed,#06b6d4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0
            }}>🏛️</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 16 }}>{classroom.subject?.name || classroom.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                Year {classroom.year} • {classroom.students?.length || 0} students • {classroom.session}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                { key: 'chat', label: '💬 Chat' },
                { key: 'assignments', label: '📝 Assignments' },
                { key: 'marks', label: '📊 Marks' },
                { key: 'attendance', label: '✅ Attendance' },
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

          {/* ── CHAT TAB ── */}
          {tab === 'chat' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0, background: 'rgba(13,13,43,0.4)' }}>
                <span style={{ fontSize: 12, color: 'var(--text3)', fontWeight: 600 }}>Send as:</span>
                {[
                  { key: 'text', label: '💬 Message' },
                  { key: 'announcement', label: '📣 Announcement' },
                ].map(t => (
                  <button
                    key={t.key}
                    onClick={() => setMsgType(t.key)}
                    className={`btn btn-sm ${msgType === t.key ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {messages.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">💬</div>
                    <h3>No messages yet</h3>
                    <p style={{ color: 'var(--text3)', fontSize: 14 }}>Start the conversation with your students 📚</p>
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

              <div style={{
                padding: '12px 20px', borderTop: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', gap: 10,
                background: 'var(--bg2)', flexShrink: 0,
              }}>
                <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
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
                  placeholder={msgType === 'announcement' ? '📣 Type an announcement...' : '💬 Type a message...'}
                  style={{ flex: 1 }}
                />
                <button onClick={() => sendMessage()} className="chat-send-btn" disabled={!newMsg.trim() && !imgUploading}>➤</button>
              </div>
            </div>
          )}

          {/* ── ASSIGNMENTS TAB ── */}
          {tab === 'assignments' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>📝 Assignments ({assignments.length})</div>
                <button
                  className="btn btn-primary"
                  onClick={() => { setAssignForm({ title: '', description: '', dueDate: '', maxMarks: '' }); setEditAssignId(null); setShowAssignModal(true); }}
                >
                  + New Assignment
                </button>
              </div>
              {assignments.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📝</div>
                  <h3>No assignments yet</h3>
                  <p style={{ color: 'var(--text3)', fontSize: 14 }}>Post your first assignment for this classroom</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {assignments.map(a => {
                    const due = a.dueDate ? new Date(a.dueDate) : null;
                    const overdue = due && due < new Date();
                    return (
                      <div key={a._id} className="card" style={{ padding: 20, borderLeft: `4px solid ${overdue ? '#ef4444' : 'var(--purple)'}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                          <div>
                            <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>{a.title}</div>
                            <div style={{ display: 'flex', gap: 8 }}>
                              {overdue ? <span className="badge badge-red">⚠️ Overdue</span> : <span className="badge badge-green">📅 Active</span>}
                              {a.maxMarks && <span className="badge badge-purple">{a.maxMarks} marks</span>}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setAssignForm({ title: a.title, description: a.description, dueDate: a.dueDate?.split('T')[0] || '', maxMarks: a.maxMarks || '' });
                                setEditAssignId(a._id);
                                setShowAssignModal(true);
                              }}
                            >✏️</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteAssign(a._id)}>🗑️</button>
                          </div>
                        </div>
                        <p style={{ fontSize: 14, color: 'var(--text3)', lineHeight: 1.6, marginBottom: due ? 10 : 0 }}>{a.description}</p>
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

          {/* ── MARKS TAB ── */}
          {tab === 'marks' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>📊 Marks</div>
                <button className="btn btn-primary" onClick={saveMarks}>💾 Save All Marks</button>
              </div>
              {marks.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📊</div>
                  <h3>No students enrolled yet</h3>
                </div>
              ) : (
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: 'rgba(124,58,237,0.1)' }}>
                          {['Student', 'Roll No.', 'ST-1 (/25)', 'ST-2 (/25)', 'ST-3 (/25)', 'End Term (/100)', 'Total'].map(h => (
                            <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: 'var(--text3)', whiteSpace: 'nowrap', borderBottom: '1px solid var(--border)' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {marks.map((m, i) => {
                          const sid = String(m.student?._id);
                          const d = marksData[sid] || { st1: '', st2: '', st3: '', endTerm: '' };
                          const total = (Number(d.st1) || 0) + (Number(d.st2) || 0) + (Number(d.st3) || 0) + (Number(d.endTerm) || 0);
                          return (
                            <tr key={m._id} style={{ borderBottom: '1px solid var(--border)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                              <td style={{ padding: '10px 16px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: '#fff', flexShrink: 0, overflow: 'hidden' }}>
                                    {m.student?.avatar
                                      ? <img src={m.student.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                      : m.student?.name?.charAt(0)
                                    }
                                  </div>
                                  <div style={{ fontSize: 13, fontWeight: 600 }}>{m.student?.name}</div>
                                </div>
                              </td>
                              <td style={{ padding: '10px 16px', fontSize: 13, color: 'var(--text3)' }}>{m.student?.rollNumber || '—'}</td>
                              {['st1', 'st2', 'st3', 'endTerm'].map(field => (
                                <td key={field} style={{ padding: '10px 16px' }}>
                                  <input
                                    type="number"
                                    value={d[field]}
                                    onChange={e => handleMarkInput(sid, field, e.target.value)}
                                    style={{
                                      width: 64, padding: '6px 10px', background: 'var(--glass)',
                                      border: '1px solid var(--border)', borderRadius: 8,
                                      color: 'var(--text)', fontSize: 13, fontFamily: 'Inter,sans-serif',
                                      outline: 'none', textAlign: 'center',
                                    }}
                                    min="0"
                                    max={field === 'endTerm' ? 100 : 25}
                                  />
                                </td>
                              ))}
                              <td style={{ padding: '10px 16px' }}>
                                <span style={{
                                  fontSize: 14, fontWeight: 800,
                                  color: total >= 125 ? 'var(--green, #10b981)' : total >= 87 ? 'var(--yellow, #f59e0b)' : '#ef4444'
                                }}>
                                  {total} / 175
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {marksSaved && (
                <div style={{ marginTop: 12, padding: '10px 16px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10, fontSize: 13, color: '#10b981', fontWeight: 600 }}>
                  ✅ All marks saved successfully!
                </div>
              )}
            </div>
          )}

          {/* ── ATTENDANCE TAB ── */}
          {tab === 'attendance' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              <div style={{ textAlign: 'center', padding: 40 }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
                <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>Mark Attendance</div>
                <p style={{ color: 'var(--text3)', fontSize: 14, marginBottom: 24 }}>Use the dedicated attendance page to mark and view records</p>
                <button className="btn btn-primary" onClick={() => navigate(`/teacher/attendance/${id}`)}>
                  📋 Go to Attendance Page
                </button>
              </div>
            </div>
          )}

          {/* ── INFO TAB ── */}
          {tab === 'info' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 16, marginBottom: 24 }}>
                {[
                  ['📚 Subject', classroom.subject?.name || '—'],
                  ['🔖 Subject Code', classroom.subject?.code || '—'],
                  ['🎓 Year', `Year ${classroom.year}`],
                  ['📅 Session', classroom.session || '—'],
                  ['🏢 Department', classroom.department || 'All departments'],
                  ['👥 Students Enrolled', `${classroom.students?.length || 0} students`],
                ].map(([label, value]) => (
                  <div key={label} className="card" style={{ padding: 18 }}>
                    <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 6, fontWeight: 600 }}>{label}</div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{value}</div>
                  </div>
                ))}
              </div>
              <div className="card">
                <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>👥 Enrolled Students</div>
                {classroom.students?.length === 0 ? (
                  <div style={{ color: 'var(--text3)', fontSize: 14 }}>No students enrolled</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {classroom.students?.map((s, i) => (
                      <div key={s._id || i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'var(--glass)', borderRadius: 10, border: '1px solid var(--border)' }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', fontSize: 14, flexShrink: 0, overflow: 'hidden' }}>
                          {s.avatar
                            ? <img src={s.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            : s.name?.charAt(0)
                          }
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{s.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text3)' }}>{s.email} {s.rollNumber && `• ${s.rollNumber}`}</div>
                        </div>
                        {s.department && <span className="badge badge-purple" style={{ fontSize: 11 }}>{s.department}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Assignment Modal */}
      {showAssignModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowAssignModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">{editAssignId ? '✏️ Edit Assignment' : '📝 New Assignment'}</h3>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAssignSubmit}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={assignForm.title} onChange={e => setAssignForm(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description / Instructions</label>
                <textarea className="form-textarea" style={{ minHeight: 100 }} value={assignForm.description} onChange={e => setAssignForm(p => ({ ...p, description: e.target.value }))} required />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="form-input" type="datetime-local" value={assignForm.dueDate} onChange={e => setAssignForm(p => ({ ...p, dueDate: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Marks</label>
                  <input className="form-input" type="number" value={assignForm.maxMarks} onChange={e => setAssignForm(p => ({ ...p, maxMarks: e.target.value }))} placeholder="e.g. 20" />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>
                {editAssignId ? '💾 Update Assignment' : '🚀 Post Assignment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}