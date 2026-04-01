import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, fetchMe } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tab, setTab] = useState('info');
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', bio: user?.bio || '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const imgRef = useRef();

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error('Image must be under 2MB');
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64 = ev.target.result;
      try {
        await api.put('/profile', { avatar: base64 });
        await fetchMe();
        toast.success('Profile picture updated!');
      } catch (e) { toast.error('Failed to update avatar'); }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/profile', form);
      await fetchMe();
      toast.success('Profile updated!');
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) return toast.error('Passwords do not match');
    if (pwForm.newPassword.length < 6) return toast.error('Password min 6 chars');
    setSaving(true);
    try {
      await api.put('/profile', { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div className="page-layout">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="main-content">
        <Navbar setMobileOpen={setMobileOpen} />
        <div className="page-body">
          <div className="section-header">
            <div><div className="section-title">👤 My Profile</div><div className="section-subtitle">Manage your account</div></div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24 }}>
            {/* Avatar card */}
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <div onClick={() => imgRef.current.click()} style={{ width: 110, height: 110, borderRadius: '50%', background: 'linear-gradient(135deg,#7c3aed,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 800, color: '#fff', margin: '0 auto 16px', cursor: 'pointer', overflow: 'hidden', border: '3px solid rgba(124,58,237,0.4)', position: 'relative', transition: 'transform 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                {user?.avatar ? <img src={user.avatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : user?.name?.charAt(0)}
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0'}>
                  <span style={{ fontSize: 24 }}>📷</span>
                </div>
              </div>
              <input ref={imgRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
              <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 4 }}>{user?.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 12 }}>{user?.email}</div>
              <span className="badge badge-purple" style={{ fontSize: 12 }}>{user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}</span>
              {user?.year && <div style={{ marginTop: 8 }}><span className="badge badge-cyan">Year {user.year}</span></div>}
              {user?.department && <div style={{ marginTop: 8, fontSize: 13, color: 'var(--text3)' }}>{user.department}</div>}
              <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 16 }}>Click photo to change • Max 2MB</p>
            </div>

            {/* Form area */}
            <div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
                {[['info', '📝 Info'], ['password', '🔒 Password']].map(([t, l]) => (
                  <button key={t} onClick={() => setTab(t)} className={`btn ${tab === t ? 'btn-primary' : 'btn-secondary'} btn-sm`}>{l}</button>
                ))}
              </div>

              {tab === 'info' && (
                <div className="card">
                  <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Edit Information</div>
                  <form onSubmit={handleSaveInfo}>
                    <div className="form-grid">
                      <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required /></div>
                      <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} /></div>
                    </div>
                    <div className="form-group"><label className="form-label">Bio</label><textarea className="form-textarea" value={form.bio} onChange={e => setForm(p => ({ ...p, bio: e.target.value }))} placeholder="Tell something about yourself..." style={{ minHeight: 80 }} /></div>
                    <div style={{ padding: '14px 18px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 10, marginBottom: 20 }}>
                      <div style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 8 }}>Read-only fields</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        {[['Email', user?.email], ['Role', user?.role], ['Dept.', user?.department || '—'], ['Roll No.', user?.rollNumber || '—']].map(([l, v]) => (
                          <div key={l}><span style={{ fontSize: 11, color: 'var(--text3)' }}>{l}: </span><span style={{ fontSize: 13, fontWeight: 600 }}>{v}</span></div>
                        ))}
                      </div>
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? '⏳ Saving...' : '💾 Save Changes'}</button>
                  </form>
                </div>
              )}

              {tab === 'password' && (
                <div className="card">
                  <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Change Password</div>
                  <form onSubmit={handleChangePassword}>
                    <div className="form-group"><label className="form-label">Current Password</label><input className="form-input" type="password" value={pwForm.currentPassword} onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))} required /></div>
                    <div className="form-group"><label className="form-label">New Password</label><input className="form-input" type="password" value={pwForm.newPassword} onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))} required /></div>
                    <div className="form-group"><label className="form-label">Confirm New Password</label><input className="form-input" type="password" value={pwForm.confirmPassword} onChange={e => setPwForm(p => ({ ...p, confirmPassword: e.target.value }))} required /></div>
                    <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? '⏳ Updating...' : '🔒 Update Password'}</button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}