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
  const [loadingMarks, setLoadingMarks] = useState(false);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ title: '', description: '', dueDate: '', maxMarks: '' });
  const [editAssignId, setEditAssignId] = useState(null);

  const [marksData, setMarksData] = useState({});
  const [savingMarks, setSavingMarks] = useState(false);
  const [marksSaved, setMarksSaved] = useState(false);

  const endRef = useRef(null);
  const fileRef = useRef(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchClassroom();
    fetchAssignments();
  }, [id]);

  useEffect(() => {
    if (tab === 'marks') fetchMarks();
  }, [tab]);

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

  // ✅ FIXED: correct API URL /marks/:classroomId (not /marks/classroom/:id)
  const fetchMarks = async () => {
    setLoadingMarks(true);
    try {
      const { data } = await api.get(`/marks/${id}`);
      const list = Array.isArray(data) ? data : [];
      setMarks(list);
      const init = {};
      list.forEach(m => {
        const sid = String(m.student?._id || m.student);
        if (sid && sid !== 'undefined') {
          init[sid] = {
            st1: m.st1 ?? '',
            st2: m.st2 ?? '',
            st3: m.st3 ?? '',
            endTerm: m.endTerm ?? ''
          };
        }
      });
      setMarksData(init);
    } catch (e) {
      console.error('Marks fetch error:', e);
      setMarks([]);
      setMarksData({});
      toast.error('Failed to load marks');
    } finally {
      setLoadingMarks(false);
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
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be under 5MB'); return; }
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
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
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
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const handleDeleteAssign = async (aId) => {
    if (!confirm('Delete this assignment?')) return;
    try { await api.delete(`/teacher/assignments/${aId}`); toast.success('Deleted'); fetchAssignments(); } catch {}
  };

  const handleMarkInput = (studentId, field, value) => {
    setMarksData(prev => ({
      ...prev,
      [String(studentId)]: { ...prev[String(studentId)], [field]: value }
    }));
    setMarksSaved(false);
  };

  // ✅ FIXED: correct API URL PUT /marks/:classroomId/student/:studentId
  const saveMarks = async () => {
    setSavingMarks(true);
    try {
      let saved = 0;
      for (const [studentId, scores] of Object.entries(marksData)) {
        if (!studentId || studentId === 'undefined') continue;
        await api.put(`/marks/${id}/student/${studentId}`, {
          st1: scores.st1 !== '' ? Number(scores.st1) : undefined,
          st2: scores.st2 !== '' ? Number(scores.st2) : undefined,
          st3: scores.st3 !== '' ? Number(scores.st3) : undefined,
          endTerm: scores.endTerm !== '' ? Number(scores.endTerm) : undefined,
        });
        saved++;
      }
      toast.success(`Marks saved for ${saved} students!`);
      setMarksSaved(true);
      fetchMarks();
    } catch (e) {
      console.error('Save marks error:', e);
      toast.error('Failed to save marks: ' + (e.response?.data?.message || e.message));
    } finally {
      setSavingMarks(false);
    }
  };

  if (!classroom) {
    return (
      <div className="page-layout">
        <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
        <div className="main-content">
          <Navbar setMobileOpen={setMobileOpen} />
          <div className="page-body">
            <div className="empty-state"><div className="empty-state-icon">⏳</div><h3>Loading classroom...</h3></div>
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

          {/* ── HEADER ── */}
          <div style={{
            padding: '14px 24px', borderBottom: '1px solid var(--border)',
            background: 'var(--bg2)', display: 'flex', alignItems: 'center',
            gap: 16, flexWrap: 'wrap', flexShrink: 0,
          }}>
            <button onClick={() => navigate('/teacher')}
              style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 20, padding: 4 }}>←</button>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>🏛️</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 17 }}>{classroom.subject?.name || classroom.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                Year {classroom.year} {classroom.section && classroom.section !== 'General' ? `• Sec ${classroom.section}` : ''} • {classroom.students?.length || 0} students • {classroom.session}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { key: 'chat', label: '💬 Chat' },
                { key: 'assignments', label: '📝 Assignments' },
                { key: 'marks', label: '📊 Marks' },
                { key: 'attendance', label: '✅ Attendance' },
                { key: 'info', label: 'ℹ️ Info' },
              ].map(t => (
                <button key={t.key} onClick={() => setTab(t.key)}
                  className={`btn btn-sm ${tab === t.key ? 'btn-primary' : 'btn-secondary'}`}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* ── CHAT TAB ── */}
          {tab === 'chat' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ padding: '8px 20px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0, background: 'rgba(13,20,36,0.6)' }}>
                <span style={{ fontSize: 12, color: 'var(--text3)', fontWeight: 600 }}>Type:</span>
                {[{ key: 'text', label: '💬 Message' }, { key: 'announcement', label: '📣 Announcement' }].map(t => (
                  <button key={t.key} onClick={() => setMsgType(t.key)}
                    className={`btn btn-sm ${msgType === t.key ? 'btn-primary' : 'btn-secondary'}`}>{t.label}</button>
                ))}
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {messages.length === 0 ? (
                  <div className="empty-state"><div className="empty-state-icon">💬</div><h3>No messages yet</h3><p>Start the conversation!</p></div>
                ) : messages.map(m => {
                  const isOwn = String(m.sender?._id) === String(user?._id);
                  return (
                    <div key={m._id} className={`chat-message ${isOwn ? 'own' : ''}`}>
                      <div className="msg-avatar" style={{ overflow: 'hidden' }}>
                        {m.sender?.avatar
                          ? <img src={m.sender.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                          : m.sender?.name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div className="msg-bubble">
                        <div className="msg-sender">
                          {m.sender?.name}
                          <span className={`badge ${m.sender?.role === 'teacher' ? 'badge-cyan' : 'badge-purple'}`} style={{ fontSize: 9 }}>{m.sender?.role}</span>
                          {m.type === 'announcement' && <span className="badge badge-yellow" style={{ fontSize: 9 }}>📣 Announcement</span>}
                        </div>
                        {m.imageData
                          ? <img src={m.imageData} alt="shared" style={{ maxWidth: '100%', maxHeight: 280, borderRadius: 8, marginTop: 6, cursor: 'pointer' }} onClick={() => window.open(m.imageData, '_blank')} />
                          : <div style={{ marginTop: 4, lineHeight: 1.5 }}>{m.content}</div>}
                        <div className="msg-time">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg2)', flexShrink: 0 }}>
                <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                <button onClick={() => fileRef.current?.click()} className="btn btn-secondary btn-sm" style={{ height: 44, padding: '0 14px' }} disabled={imgUploading}>
                  {imgUploading ? '⏳' : '📷'}
                </button>
                <input className="chat-input" value={newMsg} onChange={e => setNewMsg(e.target.value)} onKeyDown={handleKeyDown}
                  placeholder={msgType === 'announcement' ? '📣 Type announcement...' : '💬 Type a message...'} style={{ flex: 1 }} />
                <button onClick={() => sendMessage()} className="chat-send-btn" disabled={!newMsg.trim() && !imgUploading}>➤</button>
              </div>
            </div>
          )}

          {/* ── ASSIGNMENTS TAB ── */}
          {tab === 'assignments' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <div style={{ fontSize: 18, fontWeight: 800 }}>📝 Assignments ({assignments.length})</div>
                <button className="btn btn-primary" onClick={() => { setAssignForm({ title: '', description: '', dueDate: '', maxMarks: '' }); setEditAssignId(null); setShowAssignModal(true); }}>
                  + New Assignment
                </button>
              </div>
              {assignments.length === 0 ? (
                <div className="empty-state"><div className="empty-state-icon">📝</div><h3>No assignments yet</h3></div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {assignments.map(a => {
                    const due = a.dueDate ? new Date(a.dueDate) : null;
                    const overdue = due && due < new Date();
                    return (
                      <div key={a._id} className="card" style={{ padding: 20, borderLeft: `4px solid ${overdue ? 'var(--red)' : 'var(--purple)'}` }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                          <div>
                            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>{a.title}</div>
                            <div style={{ display: 'flex', gap: 8 }}>
                              {overdue ? <span className="badge badge-red">⚠️ Overdue</span> : <span className="badge badge-green">📅 Active</span>}
                              {a.maxMarks && <span className="badge badge-purple">{a.maxMarks} marks</span>}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => { setAssignForm({ title: a.title, description: a.description, dueDate: a.dueDate?.split('T')[0] || '', maxMarks: a.maxMarks || '' }); setEditAssignId(a._id); setShowAssignModal(true); }}>✏️</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteAssign(a._id)}>🗑️</button>
                          </div>
                        </div>
                        <p style={{ fontSize: 14, color: 'var(--text3)', lineHeight: 1.6 }}>{a.description}</p>
                        {due && <div style={{ fontSize: 13, color: overdue ? 'var(--red)' : 'var(--cyan)', fontWeight: 600, marginTop: 8 }}>📅 Due: {due.toLocaleDateString()}</div>}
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
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>📊 Marks Entry</div>
                  <div style={{ fontSize: 13, color: 'var(--text3)', marginTop: 3 }}>
                    {marks.length} student{marks.length !== 1 ? 's' : ''} • Click cells to edit, then Save
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-secondary" onClick={fetchMarks} disabled={loadingMarks}>🔄 Refresh</button>
                  <button className="btn btn-primary" onClick={saveMarks} disabled={savingMarks || marks.length === 0}>
                    {savingMarks ? '💾 Saving...' : '💾 Save All Marks'}
                  </button>
                </div>
              </div>

              {loadingMarks ? (
                <div className="empty-state"><div className="empty-state-icon">⏳</div><p>Loading students...</p></div>
              ) : marks.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📊</div>
                  <h3>No students found</h3>
                  <p style={{ color: 'var(--text3)', fontSize: 14, maxWidth: 360, margin: '8px auto 0' }}>
                    Students must be enrolled in this classroom. Ask admin to enroll students or check classroom setup.
                  </p>
                  <button className="btn btn-secondary" style={{ marginTop: 16 }} onClick={fetchMarks}>🔄 Try Again</button>
                </div>
              ) : (
                <>
                  {/* Legend */}
                  <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
                    {[['ST-1', '/25', 'var(--blue)'], ['ST-2', '/25', 'var(--cyan)'], ['ST-3', '/25', 'var(--purple)'], ['End Term', '/100', 'var(--green)']].map(([name, max, color]) => (
                      <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                        <div style={{ width: 8, height: 8, borderRadius: 2, background: color }} />
                        <span style={{ color: 'var(--text3)' }}>{name} <strong style={{ color }}>{max}</strong></span>
                      </div>
                    ))}
                  </div>

                  <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg2)' }}>
                            <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: 'var(--text3)', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>Student</th>
                            <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 12, fontWeight: 700, color: 'var(--text3)', borderBottom: '1px solid var(--border)' }}>Roll No.</th>
                            {[['ST-1', 'var(--blue)', '/25'], ['ST-2', 'var(--cyan)', '/25'], ['ST-3', 'var(--purple)', '/25'], ['End Term', 'var(--green)', '/100']].map(([h, color, max]) => (
                              <th key={h} style={{ padding: '14px 16px', fontSize: 12, fontWeight: 700, color, borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap', textAlign: 'center' }}>{h}<span style={{ color: 'var(--text3)', fontWeight: 400 }}> {max}</span></th>
                            ))}
                            <th style={{ padding: '14px 16px', fontSize: 12, fontWeight: 700, color: 'var(--text3)', borderBottom: '1px solid var(--border)', textAlign: 'center' }}>Total /175</th>
                          </tr>
                        </thead>
                        <tbody>
                          {marks.map((m, i) => {
                            const studentObj = m.student;
                            const sid = String(studentObj?._id || studentObj);
                            const d = marksData[sid] || { st1: '', st2: '', st3: '', endTerm: '' };
                            const total = (Number(d.st1) || 0) + (Number(d.st2) || 0) + (Number(d.st3) || 0) + (Number(d.endTerm) || 0);
                            const pct = Math.round((total / 175) * 100);
                            const scoreColor = pct >= 70 ? 'var(--green)' : pct >= 50 ? 'var(--yellow)' : total > 0 ? 'var(--red)' : 'var(--text3)';

                            return (
                              <tr key={sid || i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)' }}>
                                <td style={{ padding: '12px 16px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <div style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, color: '#fff', flexShrink: 0, overflow: 'hidden' }}>
                                      {studentObj?.avatar
                                        ? <img src={studentObj.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        : studentObj?.name?.charAt(0)?.toUpperCase() || '?'}
                                    </div>
                                    <div>
                                      <div style={{ fontSize: 13, fontWeight: 600 }}>{studentObj?.name || 'Unknown'}</div>
                                      <div style={{ fontSize: 11, color: 'var(--text3)' }}>Y{studentObj?.year}{studentObj?.section}</div>
                                    </div>
                                  </div>
                                </td>
                                <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text3)' }}>{studentObj?.rollNumber || '—'}</td>
                                {[['st1', 25, 'var(--blue)'], ['st2', 25, 'var(--cyan)'], ['st3', 25, 'var(--purple)'], ['endTerm', 100, 'var(--green)']].map(([field, max, color]) => (
                                  <td key={field} style={{ padding: '10px 16px', textAlign: 'center' }}>
                                    <input
                                      type="number"
                                      value={d[field]}
                                      onChange={e => handleMarkInput(sid, field, e.target.value)}
                                      style={{
                                        width: 68, padding: '8px 10px',
                                        background: 'var(--bg2)',
                                        border: `1px solid ${d[field] !== '' ? color : 'var(--border)'}`,
                                        borderRadius: 8,
                                        color: 'var(--text)', fontSize: 14, fontFamily: 'Space Grotesk, sans-serif',
                                        fontWeight: 700,
                                        outline: 'none', textAlign: 'center',
                                        transition: 'border-color 0.2s',
                                      }}
                                      min="0" max={max}
                                      placeholder="—"
                                      onFocus={e => e.target.style.borderColor = color}
                                      onBlur={e => e.target.style.borderColor = d[field] !== '' ? color : 'var(--border)'}
                                    />
                                  </td>
                                ))}
                                <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                  <div style={{ fontFamily: 'Space Grotesk', fontSize: 16, fontWeight: 900, color: scoreColor }}>
                                    {total > 0 ? total : '—'}
                                  </div>
                                  {total > 0 && <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>{pct}%</div>}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {marksSaved && (
                    <div style={{ marginTop: 12, padding: '12px 16px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10, fontSize: 13, color: 'var(--green)', fontWeight: 600 }}>
                      ✅ All marks saved successfully!
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ── ATTENDANCE TAB ── */}
          {tab === 'attendance' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              <div style={{ textAlign: 'center', padding: '40px 24px' }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
                <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Attendance</div>
                <p style={{ color: 'var(--text3)', fontSize: 14, marginBottom: 24 }}>
                  Mark and view attendance records for this classroom
                </p>
                <button className="btn btn-primary" style={{ padding: '12px 32px' }} onClick={() => navigate(`/teacher/attendance/${id}`)}>
                  📋 Open Attendance Page
                </button>
              </div>
            </div>
          )}

          {/* ── INFO TAB ── */}
          {tab === 'info' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 16, marginBottom: 24 }}>
                {[
                  ['📚 Subject', classroom.subject?.name || '—'],
                  ['🔖 Code', classroom.subject?.code || '—'],
                  ['🎓 Year', `Year ${classroom.year}`],
                  ['📝 Section', classroom.section || 'General'],
                  ['📅 Session', classroom.session || '—'],
                  ['👥 Students', `${classroom.students?.length || 0} enrolled`],
                ].map(([label, value]) => (
                  <div key={label} className="card" style={{ padding: 18 }}>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{value}</div>
                  </div>
                ))}
              </div>

              <div className="card">
                <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>👥 Enrolled Students ({classroom.students?.length || 0})</div>
                {!classroom.students?.length ? (
                  <div style={{ color: 'var(--text3)', fontSize: 14, padding: '20px 0', textAlign: 'center' }}>No students enrolled</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {classroom.students.map((s, i) => (
                      <div key={s._id || i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'var(--glass)', borderRadius: 10, border: '1px solid var(--border)' }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--grad)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#fff', fontSize: 14, flexShrink: 0, overflow: 'hidden' }}>
                          {s.avatar ? <img src={s.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : s.name?.charAt(0)}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 14, fontWeight: 600 }}>{s.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text3)' }}>{s.rollNumber && `${s.rollNumber} • `}Y{s.year}{s.section}</div>
                        </div>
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
                <label className="form-label">Title *</label>
                <input className="form-input" value={assignForm.title} onChange={e => setAssignForm(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" style={{ minHeight: 90 }} value={assignForm.description} onChange={e => setAssignForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="form-input" type="datetime-local" value={assignForm.dueDate} onChange={e => setAssignForm(p => ({ ...p, dueDate: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Marks</label>
                  <input className="form-input" type="number" value={assignForm.maxMarks} onChange={e => setAssignForm(p => ({ ...p, maxMarks: e.target.value }))} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>
                {editAssignId ? '💾 Update' : '🚀 Post Assignment'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}