import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import '../styles/login.css';

const STEPS = { UNI: 'uni', EMAIL: 'email', OTP: 'otp', FORM: 'form', PENDING: 'pending' };
const SECTIONS = ['A', 'B', 'C', 'D', 'E'];

export default function Register() {
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [step, setStep] = useState(STEPS.UNI);
  const [uniCode, setUniCode] = useState('');
  const [uniInfo, setUniInfo] = useState(null);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [allSubjects, setAllSubjects] = useState([]);

  const [form, setForm] = useState({
    name: '', password: '', confirmPassword: '',
    rollNumber: '', year: 1, section: 'A', department: '', phone: '', parentEmail: '',
    preferredSubjects: [],
  });

  // Teacher assignment state
  const [selectedYears, setSelectedYears] = useState([]);
  const [yearSections, setYearSections] = useState({}); // { 1: ['A'], 2: ['B'] }
  const [yearSubjects, setYearSubjects] = useState({});  // { 1: ['subId1'] }

  useEffect(() => {
    if (step === STEPS.FORM) fetchAllSubjects();
  }, [step]);

  const fetchAllSubjects = async () => {
    try {
      const { data } = await axios.get(`/api/register/subjects-all?uniCode=${uniCode}`);
      setAllSubjects(data);
    } catch {}
  };

  const subjectsByYear = (y) => allSubjects.filter(s => s.year === y);

  const handleCheckUni = async () => {
    if (!uniCode.trim()) return toast.error('Enter university code');
    setLoading(true);
    try {
      const { data } = await axios.get(`/api/register/check-uni?code=${uniCode.trim()}`);
      setUniInfo(data); setStep(STEPS.EMAIL);
      toast.success(`Found: ${data.name} ✅`);
    } catch (e) { toast.error(e.response?.data?.message || 'University not found'); }
    finally { setLoading(false); }
  };

  const handleSendOTP = async () => {
    if (!email.trim()) return toast.error('Enter your email');
    setLoading(true);
    try {
      await axios.post('/api/register/send-otp', { email: email.trim(), universityCode: uniCode });
      setStep(STEPS.OTP); toast.success('OTP sent to your email!');
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to send OTP'); }
    finally { setLoading(false); }
  };

  const handleVerifyOTP = async () => {
    const code = otp.join('');
    if (code.length !== 6) return toast.error('Enter full 6-digit OTP');
    setLoading(true);
    try {
      await axios.post('/api/register/verify-otp', { email, otp: code, universityCode: uniCode });
      setStep(STEPS.FORM); toast.success('Email verified! ✅');
    } catch (e) { toast.error(e.response?.data?.message || 'Invalid OTP'); }
    finally { setLoading(false); }
  };

  const handleOTPInput = (val, idx) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp]; next[idx] = val.slice(-1); setOtp(next);
    if (val && idx < 5) document.getElementById(`rotp-${idx + 1}`)?.focus();
  };

  const handleOTPKey = (e, idx) => {
    if (e.key === 'Backspace') {
      const next = [...otp];
      if (next[idx]) { next[idx] = ''; setOtp(next); }
      else if (idx > 0) document.getElementById(`rotp-${idx - 1}`)?.focus();
    }
  };

  const toggleYear = (y) => {
    setSelectedYears(prev => prev.includes(y) ? prev.filter(x => x !== y) : [...prev, y]);
    if (!yearSections[y]) setYearSections(p => ({ ...p, [y]: ['A'] }));
    if (!yearSubjects[y]) setYearSubjects(p => ({ ...p, [y]: [] }));
  };

  const toggleSection = (year, sec) => {
    const current = yearSections[year] || [];
    setYearSections(p => ({
      ...p,
      [year]: current.includes(sec) ? current.filter(s => s !== sec) : [...current, sec],
    }));
  };

  const toggleSubject = (year, subId) => {
    const current = yearSubjects[year] || [];
    setYearSubjects(p => ({
      ...p,
      [year]: current.includes(subId) ? current.filter(s => s !== subId) : [...current, subId],
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match');
    if (form.password.length < 6) return toast.error('Password min 6 characters');
    setLoading(true);
    try {
      if (role === 'student') {
        await axios.post('/api/register/student', { ...form, email, universityCode: uniCode });
        toast.success('Registration successful!');
        navigate('/login');
      } else {
        // Build teacherAssignments from selectedYears
        const teacherAssignments = selectedYears.map(y => ({
          year: y,
          sections: yearSections[y] || ['A'],
          subjectIds: yearSubjects[y] || [],
        }));
        const res = await axios.post('/api/register/teacher', {
          name: form.name, password: form.password, email,
          universityCode: uniCode, department: form.department, phone: form.phone,
          teacherAssignments,
        });
        if (res.data.pending) setStep(STEPS.PENDING);
        else { toast.success('Registered!'); navigate('/login'); }
      }
    } catch (e) { toast.error(e.response?.data?.message || 'Registration failed'); }
    finally { setLoading(false); }
  };

  const stepNums = { [STEPS.UNI]: 1, [STEPS.EMAIL]: 2, [STEPS.OTP]: 3, [STEPS.FORM]: 4, [STEPS.PENDING]: 4 };

  return (
    <div className="login-page">
      <div className="login-bg" />
      <div className="login-orbs"><div className="orb orb-1" /><div className="orb orb-2" /><div className="orb orb-3" /></div>

      <div className="login-left">
        <div className="login-brand">
          <span className="login-brand-icon">🎓</span>
          <h1>Join UniConnect</h1>
          <p>Register to access your university's smart academic platform.</p>
          <div style={{ marginTop: 28 }}>
            {[['1️⃣', 'Verify university code'], ['2️⃣', 'Confirm email with OTP'], ['3️⃣', 'Fill your details'], ['4️⃣', 'Start learning!']].map(([i, t]) => (
              <div key={t} className="feature-pill" style={{ marginBottom: 10 }}><span>{i}</span>{t}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-wrap">
          {/* Role Toggle */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
            {['student', 'teacher'].map(r => (
              <button key={r} onClick={() => setRole(r)} style={{ flex: 1, padding: '10px', border: 'none', borderRadius: 10, cursor: 'pointer', background: role === r ? 'linear-gradient(135deg,#7c3aed,#06b6d4)' : 'rgba(255,255,255,0.06)', color: role === r ? '#fff' : 'var(--text3)', fontWeight: 700, fontSize: 14, fontFamily: 'Inter,sans-serif', transition: 'all 0.2s' }}>
                {r === 'student' ? '🎓 Student' : '👨‍🏫 Teacher'}
              </button>
            ))}
          </div>

          {/* Step bar */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 28 }}>
            {[1, 2, 3, 4].map(n => (
              <div key={n} style={{ flex: 1, height: 4, borderRadius: 2, background: stepNums[step] >= n ? 'linear-gradient(90deg,#7c3aed,#06b6d4)' : 'rgba(255,255,255,0.1)', transition: 'background 0.3s' }} />
            ))}
          </div>

          {step === STEPS.UNI && (
            <div className="animate-up">
              <h2>University Code</h2>
              <p className="login-subtitle">Get this code from your university admin</p>
              <div className="form-group" style={{ marginTop: 20 }}>
                <label className="form-label">University Code</label>
                <input className="form-input uni-code-input" value={uniCode} onChange={e => setUniCode(e.target.value.toUpperCase())} placeholder="e.g. UNIV2024" onKeyDown={e => e.key === 'Enter' && handleCheckUni()} />
              </div>
              <button className="login-btn" onClick={handleCheckUni} disabled={loading}>{loading ? '⏳ Checking...' : 'Verify →'}</button>
              <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text3)' }}>
                Already registered? <Link to="/login" style={{ color: 'var(--cyan)', fontWeight: 600 }}>Login →</Link>
              </p>
            </div>
          )}

          {step === STEPS.EMAIL && (
            <div className="animate-up">
              <h2>Your Email</h2>
              <p className="login-subtitle">Registering at <strong style={{ color: 'var(--cyan)' }}>{uniInfo?.name}</strong></p>
              <div className="input-group" style={{ marginTop: 20 }}>
                <span className="input-icon">✉️</span>
                <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" onKeyDown={e => e.key === 'Enter' && handleSendOTP()} />
              </div>
              <button className="login-btn" style={{ marginTop: 8 }} onClick={handleSendOTP} disabled={loading}>{loading ? '⏳ Sending...' : 'Send OTP →'}</button>
              <button onClick={() => setStep(STEPS.UNI)} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', width: '100%', marginTop: 12, fontSize: 13, fontFamily: 'Inter,sans-serif' }}>← Back</button>
            </div>
          )}

          {step === STEPS.OTP && (
            <div className="animate-up">
              <h2>Verify Email</h2>
              <p className="login-subtitle">OTP sent to <strong style={{ color: 'var(--cyan)' }}>{email}</strong></p>
              <div className="otp-wrapper">
                {otp.map((d, i) => (
                  <input key={i} id={`rotp-${i}`} className="otp-input" type="text" inputMode="numeric"
                    maxLength={1} value={d}
                    onChange={e => handleOTPInput(e.target.value, i)}
                    onKeyDown={e => handleOTPKey(e, i)}
                    autoFocus={i === 0}
                  />
                ))}
              </div>
              <button className="login-btn" onClick={handleVerifyOTP} disabled={loading}>{loading ? '⏳ Verifying...' : 'Verify OTP →'}</button>
              <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
                <button onClick={() => setStep(STEPS.EMAIL)} style={{ flex: 1, background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 13, fontFamily: 'Inter,sans-serif' }}>← Back</button>
                <button onClick={handleSendOTP} style={{ flex: 1, background: 'none', border: 'none', color: 'var(--cyan)', cursor: 'pointer', fontSize: 13, fontFamily: 'Inter,sans-serif' }}>Resend OTP</button>
              </div>
            </div>
          )}

          {step === STEPS.FORM && (
            <div className="animate-up" style={{ maxHeight: '65vh', overflowY: 'auto', paddingRight: 4 }}>
              <h2>{role === 'student' ? 'Student Details' : 'Teacher Details'}</h2>
              <p className="login-subtitle">Complete your profile</p>
              <form onSubmit={handleRegister} style={{ marginTop: 16 }}>
                <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Full Name" required /></div>
                <div className="form-grid">
                  <div className="form-group"><label className="form-label">Password</label><input className="form-input" type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required /></div>
                  <div className="form-group"><label className="form-label">Confirm Password</label><input className="form-input" type="password" value={form.confirmPassword} onChange={e => setForm(p => ({ ...p, confirmPassword: e.target.value }))} required /></div>
                </div>
                <div className="form-grid">
                  <div className="form-group"><label className="form-label">Department</label><input className="form-input" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} placeholder="CS, IT, ME..." /></div>
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="+91 98765..." /></div>
                </div>

                {role === 'student' && (
                  <>
                    <div className="form-grid">
                      <div className="form-group"><label className="form-label">Roll Number</label><input className="form-input" value={form.rollNumber} onChange={e => setForm(p => ({ ...p, rollNumber: e.target.value }))} /></div>
                      <div className="form-group">
                        <label className="form-label">Year</label>
                        <select className="form-select" value={form.year} onChange={e => setForm(p => ({ ...p, year: Number(e.target.value) }))}>
                          {[1, 2, 3, 4].map(y => <option key={y} value={y}>Year {y}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Section</label>
                      <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                        {SECTIONS.map(s => (
                          <button key={s} type="button" onClick={() => setForm(p => ({ ...p, section: s }))}
                            style={{ width: 40, height: 40, borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 800, background: form.section === s ? 'var(--grad)' : 'var(--glass)', color: form.section === s ? '#fff' : 'var(--text3)', fontFamily: 'Inter,sans-serif', transition: 'all 0.2s' }}>
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="form-group"><label className="form-label">Parent Email (optional)</label><input className="form-input" type="email" value={form.parentEmail} onChange={e => setForm(p => ({ ...p, parentEmail: e.target.value }))} /></div>
                  </>
                )}

                {role === 'teacher' && (
                  <div className="form-group">
                    <label className="form-label">Years You Teach</label>
                    <p style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 8 }}>Select years, then choose sections and subjects for each</p>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                      {[1, 2, 3, 4].map(y => (
                        <button key={y} type="button" onClick={() => toggleYear(y)}
                          style={{ flex: 1, padding: '10px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, background: selectedYears.includes(y) ? 'linear-gradient(135deg,#7c3aed,#06b6d4)' : 'var(--glass)', color: selectedYears.includes(y) ? '#fff' : 'var(--text3)', fontFamily: 'Inter,sans-serif', transition: 'all 0.2s' }}>
                          Y{y}
                        </button>
                      ))}
                    </div>

                    {selectedYears.sort().map(y => (
                      <div key={y} style={{ background: 'var(--glass)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: 12, padding: 14, marginBottom: 12 }}>
                        <div style={{ fontWeight: 700, color: 'var(--purple2)', marginBottom: 10, fontSize: 14 }}>Year {y}</div>

                        <div style={{ marginBottom: 10 }}>
                          <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 6 }}>Sections you teach in Year {y}</div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {SECTIONS.map(s => (
                              <button key={s} type="button" onClick={() => toggleSection(y, s)}
                                style={{ width: 34, height: 34, borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: 13, background: (yearSections[y] || []).includes(s) ? '#7c3aed' : 'rgba(255,255,255,0.06)', color: (yearSections[y] || []).includes(s) ? '#fff' : 'var(--text3)', fontFamily: 'Inter,sans-serif', transition: 'all 0.2s' }}>
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>

                        {subjectsByYear(y).length > 0 && (
                          <div>
                            <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 6 }}>Subjects you teach in Year {y}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {subjectsByYear(y).map(sub => {
                                const sel = (yearSubjects[y] || []).includes(sub._id);
                                return (
                                  <button key={sub._id} type="button" onClick={() => toggleSubject(y, sub._id)}
                                    style={{ padding: '6px 12px', borderRadius: 20, fontSize: 11, fontWeight: 600, cursor: 'pointer', border: sel ? '1px solid var(--purple)' : '1px solid var(--border)', background: sel ? 'rgba(124,58,237,0.15)' : 'transparent', color: sel ? 'var(--purple2)' : 'var(--text3)', fontFamily: 'Inter,sans-serif', transition: 'all 0.2s' }}>
                                    {sel ? '✓ ' : ''}{sub.name}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    {selectedYears.length === 0 && (
                      <p style={{ fontSize: 12, color: 'var(--text3)', textAlign: 'center', padding: 12 }}>Select at least one year above</p>
                    )}
                  </div>
                )}

                <button type="submit" className="login-btn" style={{ marginTop: 8 }} disabled={loading}>{loading ? '⏳ Registering...' : '🚀 Complete Registration'}</button>
              </form>
            </div>
          )}

          {step === STEPS.PENDING && (
            <div className="animate-up" style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>⏳</div>
              <h2>Pending Approval</h2>
              <p style={{ color: 'var(--text3)', lineHeight: 1.7, marginTop: 12 }}>
                Your teacher registration has been submitted.<br />
                Admin will review and approve your account.<br />
                <strong style={{ color: 'var(--cyan)' }}>You'll receive an email once approved.</strong>
              </p>
              <Link to="/login"><button className="login-btn" style={{ marginTop: 24 }}>← Back to Login</button></Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}