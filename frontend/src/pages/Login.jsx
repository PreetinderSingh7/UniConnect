import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import '../styles/login.css';



export default function Login() {
  // const [step, setStep] = useState('credentials');
  const [step, setStep] = useState('credentials');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', universityCode: '' });
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleCredentials = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return toast.error('Fill all fields');
    if (!isSuperAdmin && !form.universityCode) return toast.error('Enter university code');
    setLoading(true);
    try {
      await axios.post('/api/auth/login', { ...form, isSuperAdmin });
      setStep('otp');
      toast.success('OTP sent to your email!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  const handleOTP = async () => {
    const code = otp.join('');
    if (code.length !== 6) return toast.error('Enter full 6-digit OTP');
    setLoading(true);
    try {
      const data = await login({ email: form.email, universityCode: form.universityCode, otp: code, isSuperAdmin });
      toast.success(`Welcome, ${data.user.name}!`);
      const role = data.user.role;
      navigate(role === 'superadmin' ? '/superadmin' : `/${role}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  const handleOTPInput = (val, idx) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp]; next[idx] = val.slice(-1); setOtp(next);
    if (val && idx < 5) document.getElementById(`lotp-${idx + 1}`)?.focus();
  };

  const handleOTPKey = (e, idx) => {
    if (e.key === 'Backspace') {
      const next = [...otp];
      if (next[idx]) { next[idx] = ''; setOtp(next); }
      else if (idx > 0) document.getElementById(`lotp-${idx - 1}`)?.focus();
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg" />
      <div className="login-left">
        <div className="login-brand">
          <span className="login-brand-icon">🎓</span>
          <h1>UniConnect</h1>
          <p>The professional university management platform — secure, smart, and designed for modern education.</p>
          <div className="login-features">
            {[['📊','Attendance Tracking'],['📝','Assignments'],['💬','Smart Classrooms'],['🤖','AI Assistant'],['📈','Analytics'],['🔒','OTP Login']].map(([i,l]) => (
              <div key={l} className="feature-pill"><span>{i}</span>{l}</div>
            ))}
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-wrap">
          {step === 'credentials' ? (
            <>
              <h2>Welcome Back 👋</h2>
              <p className="login-subtitle">Sign in to your university portal</p>

              {/* Super Admin Toggle */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, padding: '10px 14px', background: isSuperAdmin ? 'rgba(99,102,241,0.1)' : 'var(--glass)', border: `1px solid ${isSuperAdmin ? 'rgba(99,102,241,0.3)' : 'var(--border)'}`, borderRadius: 10, cursor: 'pointer', transition: 'all 0.2s' }}
                onClick={() => setIsSuperAdmin(p => !p)}>
                <div style={{ width: 20, height: 20, borderRadius: 5, border: `2px solid ${isSuperAdmin ? 'var(--purple2)' : 'var(--border2)'}`, background: isSuperAdmin ? 'var(--purple)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', flexShrink: 0 }}>
                  {isSuperAdmin && <span style={{ color: '#fff', fontSize: 12, lineHeight: 1 }}>✓</span>}
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, color: isSuperAdmin ? 'var(--purple2)' : 'var(--text3)' }}>
                  👑 Super Admin Login
                </span>
              </div>

              <form onSubmit={handleCredentials} style={{ marginTop: 4 }}>
                {!isSuperAdmin && (
                  <div className="form-group">
                    <label className="form-label">University Code</label>
                    <input
                      value={form.universityCode}
                      onChange={e => setForm(p => ({ ...p, universityCode: e.target.value.toUpperCase() }))}
                      className="form-input uni-code-input"
                      placeholder="e.g. UNIV2024"
                      autoComplete="off"
                    />
                  </div>
                )}
                <div className="input-group">
                  <span className="input-icon">✉️</span>
                  <input
                    type="email" value={form.email}
                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                    className="form-input" placeholder="your@email.com"
                  />
                </div>
                <div className="input-group">
                  <span className="input-icon">🔒</span>
                  <input
                    type="password" value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    className="form-input" placeholder="Password"
                  />
                </div>
                <button type="submit" className="login-btn" disabled={loading}>
                  {loading ? '⏳ Sending OTP...' : 'Continue →'}
                </button>
              </form>
              {!isSuperAdmin && (
                <p style={{ textAlign: 'center', marginTop: 18, fontSize: 13, color: 'var(--text3)' }}>
                  New here?{' '}
                  <Link to="/register" style={{ color: 'var(--cyan)', fontWeight: 600 }}>Create Account →</Link>
                </p>
              )}
            </>
          ) : (
            <div className="animate-up">
              <h2>Check Your Email 📬</h2>
              <p className="login-subtitle">OTP sent to <strong style={{ color: 'var(--cyan)' }}>{form.email}</strong></p>
              <div className="otp-wrapper">
                {otp.map((d, i) => (
                  <input
                    key={i} id={`lotp-${i}`}
                    className="otp-input"
                    type="text" inputMode="numeric"
                    maxLength={1} value={d}
                    onChange={e => handleOTPInput(e.target.value, i)}
                    onKeyDown={e => handleOTPKey(e, i)}
                    autoFocus={i === 0}
                  />
                ))}
              </div>
              <button className="login-btn" onClick={handleOTP} disabled={loading}>
                {loading ? '⏳ Verifying...' : '🔓 Sign In'}
              </button>
              <div style={{ display: 'flex', gap: 12, marginTop: 14 }}>
                <button onClick={() => { setStep('credentials'); setOtp(['','','','','','']); }} style={{ flex: 1, background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 13, fontFamily: 'Inter,sans-serif' }}>← Back</button>
                <button onClick={handleCredentials} style={{ flex: 1, background: 'none', border: 'none', color: 'var(--cyan)', cursor: 'pointer', fontSize: 13, fontFamily: 'Inter,sans-serif' }}>Resend OTP</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}