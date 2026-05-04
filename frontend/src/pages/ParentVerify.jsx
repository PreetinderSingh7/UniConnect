import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../utils/api';

export default function ParentVerify() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const action = params.get('action');

  const [passInfo, setPassInfo] = useState(null);
  const [step, setStep] = useState('loading'); // loading | info | camera | done | error | already
  const [errorMsg, setErrorMsg] = useState('');
  const [selfieData, setSelfieData] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [stream, setStream] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    loadPassInfo();
    return () => { if (stream) stream.getTracks().forEach(t => t.stop()); };
  }, []);

  const loadPassInfo = async () => {
    try {
      const { data } = await api.get(`/gatepass/parent-verify/${token}`);
      if (data.alreadyActioned) {
        setStep('already');
        setPassInfo(data.pass);
      } else {
        setPassInfo(data);
        setStep('info');
      }
    } catch (e) {
      setErrorMsg(e.response?.data?.message || 'Invalid or expired link');
      setStep('error');
    }
  };

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
      setStep('camera');
    } catch {
      setErrorMsg('Camera access denied. Please allow camera access to take your selfie.');
      setStep('error');
    }
  };

  const takeSelfie = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const data = canvas.toDataURL('image/jpeg', 0.8);
    setSelfieData(data);
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
  };

  const retakeSelfie = async () => {
    setSelfieData('');
    await startCamera();
  };

  const submit = async (act) => {
    setSubmitting(true);
    try {
      await api.post('/gatepass/parent-verify', {
        token,
        action: act,
        selfieData: act === 'approve' ? selfieData : undefined,
        reason: act === 'reject' ? rejectReason : undefined,
      });
      setStep('done');
      setPassInfo(prev => ({ ...prev, finalAction: act }));
    } catch (e) {
      setErrorMsg(e.response?.data?.message || 'Submission failed');
      setStep('error');
    } finally { setSubmitting(false); }
  };

  const styles = {
    page: { minHeight: '100vh', background: '#070c18', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, fontFamily: 'Arial, sans-serif' },
    card: { background: '#0d1424', border: '1px solid #1e3354', borderRadius: 20, padding: 32, maxWidth: 480, width: '100%', boxShadow: '0 8px 48px rgba(0,0,0,0.6)' },
    h1: { color: '#f1f5f9', fontSize: 22, fontWeight: 800, marginBottom: 8, textAlign: 'center' },
    sub: { color: '#64748b', fontSize: 14, textAlign: 'center', marginBottom: 24, lineHeight: 1.6 },
    infoRow: { display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #1e3354' },
    label: { color: '#64748b', fontSize: 13 },
    value: { color: '#f1f5f9', fontSize: 13, fontWeight: 600 },
    btnGreen: { width: '100%', padding: 14, background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: 'pointer', marginTop: 10 },
    btnRed: { width: '100%', padding: 14, background: 'linear-gradient(135deg,#dc2626,#ef4444)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: 'pointer', marginTop: 10 },
    btnBlue: { width: '100%', padding: 14, background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)', color: '#fff', border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: 'pointer', marginTop: 10 },
    btnGray: { width: '100%', padding: 12, background: 'rgba(255,255,255,0.07)', color: '#94a3b8', border: '1px solid #1e3354', borderRadius: 12, fontWeight: 600, fontSize: 14, cursor: 'pointer', marginTop: 8 },
    textarea: { width: '100%', padding: '10px 14px', background: '#0a1628', border: '1px solid #1e3354', borderRadius: 10, color: '#f1f5f9', fontSize: 14, resize: 'vertical', minHeight: 80, boxSizing: 'border-box', marginTop: 8 },
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 40 }}>🎓</div>
          <div style={{ color: '#3b82f6', fontWeight: 800, fontSize: 18, marginTop: 6 }}>UniConnect</div>
          <div style={{ color: '#475569', fontSize: 12 }}>Hostel Gate Pass Verification</div>
        </div>

        {/* LOADING */}
        {step === 'loading' && (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>⏳</div>
            <p style={{ color: '#64748b' }}>Loading gate pass details...</p>
          </div>
        )}

        {/* ERROR */}
        {step === 'error' && (
          <div style={{ textAlign: 'center', padding: 16 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>❌</div>
            <h2 style={{ ...styles.h1, color: '#ef4444' }}>Error</h2>
            <p style={styles.sub}>{errorMsg}</p>
          </div>
        )}

        {/* ALREADY ACTIONED */}
        {step === 'already' && (
          <div style={{ textAlign: 'center', padding: 16 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>ℹ️</div>
            <h2 style={styles.h1}>Already Processed</h2>
            <p style={styles.sub}>This gate pass has already been {passInfo?.status}. No further action needed.</p>
          </div>
        )}

        {/* INFO — show pass details, ask approve or reject */}
        {step === 'info' && passInfo && (
          <>
            <h2 style={styles.h1}>Gate Pass Request</h2>
            <p style={styles.sub}>
              Your child <strong style={{ color: '#f1f5f9' }}>{passInfo.studentName}</strong> has requested a gate pass from {passInfo.hostelName}.
            </p>

            <div style={{ background: '#070c18', border: '1px solid #1e3354', borderRadius: 12, padding: 16, marginBottom: 20 }}>
              {[
                ['Destination', passInfo.destination],
                ['Reason', passInfo.reason],
                ['Going Out', `${new Date(passInfo.outDate).toLocaleDateString()} at ${passInfo.outTime}`],
                ['Returning', `${new Date(passInfo.returnDate).toLocaleDateString()} at ${passInfo.returnTime}`],
                ['Type', passInfo.type],
                ['Pass No', passInfo.passNumber],
              ].map(([l, v]) => (
                <div key={l} style={styles.infoRow}>
                  <span style={styles.label}>{l}</span>
                  <span style={styles.value}>{v}</span>
                </div>
              ))}
            </div>

            {action === 'approve' ? (
              <>
                <div style={{ padding: '12px 16px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 12, marginBottom: 16 }}>
                  <p style={{ color: '#93c5fd', fontSize: 14, margin: 0, lineHeight: 1.6 }}>
                    📸 To approve, you need to <strong>take a selfie</strong> for identity verification. The warden will compare your photo with records to confirm you are the parent/guardian.
                  </p>
                </div>
                <button style={styles.btnGreen} onClick={startCamera}>📸 Take Selfie to Approve</button>
                <button style={styles.btnGray} onClick={() => setStep('reject_form')}>❌ Reject Instead</button>
              </>
            ) : (
              <>
                <div style={{ padding: '12px 16px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 12, marginBottom: 16 }}>
                  <p style={{ color: '#fca5a5', fontSize: 14, margin: 0 }}>You are rejecting this gate pass request.</p>
                </div>
                <textarea style={styles.textarea} placeholder="Reason for rejection (optional)..." value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
                <button style={styles.btnRed} onClick={() => submit('reject')} disabled={submitting}>{submitting ? 'Submitting...' : '❌ Confirm Rejection'}</button>
                <button style={styles.btnGray} onClick={() => { setStep('info'); }}>← Go Back</button>
              </>
            )}
          </>
        )}

        {/* REJECT FORM */}
        {step === 'reject_form' && (
          <>
            <h2 style={styles.h1}>Reject Gate Pass</h2>
            <p style={styles.sub}>Please provide a reason for rejection.</p>
            <textarea style={styles.textarea} placeholder="Reason for rejection..." value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
            <button style={styles.btnRed} onClick={() => submit('reject')} disabled={submitting}>{submitting ? 'Submitting...' : 'Confirm Rejection'}</button>
            <button style={styles.btnGray} onClick={() => setStep('info')}>← Back</button>
          </>
        )}

        {/* CAMERA */}
        {step === 'camera' && (
          <>
            <h2 style={styles.h1}>Take Your Selfie</h2>
            <p style={styles.sub}>Look at the camera and click capture. Make sure your face is clearly visible.</p>
            <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', marginBottom: 16, border: '2px solid #3b82f6' }}>
              <video ref={videoRef} autoPlay muted playsInline style={{ width: '100%', display: 'block', borderRadius: 14 }} />
              {/* Face guide overlay */}
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <div style={{ width: 180, height: 220, border: '3px dashed rgba(59,130,246,0.6)', borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', boxShadow: '0 0 0 2000px rgba(0,0,0,0.3)' }} />
              </div>
            </div>
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            <button style={styles.btnBlue} onClick={takeSelfie}>📸 Capture Selfie</button>
            <button style={styles.btnGray} onClick={() => { stream?.getTracks().forEach(t => t.stop()); setStep('info'); }}>← Cancel</button>
          </>
        )}

        {/* SELFIE PREVIEW — confirm before submit */}
        {step === 'camera' && selfieData && (
          <>
            <h2 style={styles.h1}>Confirm Your Photo</h2>
            <div style={{ borderRadius: 16, overflow: 'hidden', marginBottom: 16, border: '2px solid #10b981' }}>
              <img src={selfieData} alt="selfie" style={{ width: '100%', display: 'block' }} />
            </div>
            <button style={styles.btnGreen} onClick={() => submit('approve')} disabled={submitting}>{submitting ? 'Submitting...' : '✅ Approve with This Photo'}</button>
            <button style={styles.btnGray} onClick={retakeSelfie}>🔄 Retake Photo</button>
          </>
        )}

        {/* DONE */}
        {step === 'done' && (
          <div style={{ textAlign: 'center', padding: 16 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>{passInfo?.finalAction === 'approve' ? '✅' : '❌'}</div>
            <h2 style={{ ...styles.h1, color: passInfo?.finalAction === 'approve' ? '#10b981' : '#ef4444' }}>
              {passInfo?.finalAction === 'approve' ? 'Approved!' : 'Rejected'}
            </h2>
            <p style={styles.sub}>
              {passInfo?.finalAction === 'approve'
                ? 'Your approval has been recorded. The warden will verify your identity and give final approval to your child.'
                : 'The gate pass request has been rejected. Your child has been notified.'}
            </p>
            <div style={{ padding: '12px 16px', background: 'rgba(255,255,255,0.04)', border: '1px solid #1e3354', borderRadius: 12, marginTop: 16 }}>
              <p style={{ color: '#64748b', fontSize: 12, margin: 0 }}>You can close this window.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}