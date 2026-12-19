import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const nav = useNavigate(); const [sp] = useSearchParams(); const { login, user } = useAuth();
  const next = sp.get('next') && sp.get('next').startsWith('/') ? sp.get('next') : '/account';
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState(''); const [code, setCode] = useState('');
  const [dev, setDev] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [wait, setWait] = useState(0);
  useEffect(() => { if (user) nav(next, { replace: true }); }, [user]);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);

  async function send(e) {
    e?.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api.post('/auth/request-otp', { phone }); setDev(r.devOtp || ''); setStep('code'); setCode(''); setWait(30); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  async function verify(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api.post('/auth/verify-otp', { phone, code }); login(r.token, r.user); nav(r.isNew && next === '/account' ? '/account/profile' : next, { replace: true }); }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  return (<div className="wrap page"><div className="login-card">
    <h1>{step === 'phone' ? 'Sign in' : 'Enter the code'}</h1>
    {step === 'phone' ? <>
      <p className="muted" style={{ marginBottom: 18 }}>Use your mobile number. We will send a 6-digit code. No password needed.</p>
      <form className="form" onSubmit={send}>
        <label>Mobile number<div className="phone"><span>+91</span><input required autoFocus inputMode="numeric" autoComplete="tel-national" maxLength={10} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="10-digit number" /></div></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn dark" disabled={busy || phone.length !== 10}>{busy ? 'Sending…' : 'Send code'}</button>
      </form></> : <>
      <p className="muted" style={{ marginBottom: 18 }}>We sent a code to +91 {phone}. <button className="link" onClick={() => { setStep('phone'); setErr(''); }}>Change number</button></p>
      {dev && <p className="ok" style={{ marginBottom: 14 }}>Development mode: your code is <b>{dev}</b>. Real SMS is not connected yet.</p>}
      <form className="form" onSubmit={verify}>
        <label>6-digit code<input required autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} style={{ letterSpacing: '.4em', fontSize: 22, textAlign: 'center' }} /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn dark" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Verify and continue'}</button>
        <button type="button" className="link" disabled={wait > 0 || busy} onClick={send} style={{ justifySelf: 'center' }}>{wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}</button>
      </form></>}
  </div></div>);
}
