import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api, rupees } from '../api';
import { useAuth } from '../auth.jsx';

const fdate = s => new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const flow = ['new', 'confirmed', 'packed', 'shipped', 'delivered'];

function Orders() {
  const [list, setList] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api.uget('/me/orders').then(setList).catch(e => setErr(e.message)); }, []);
  if (err) return <p className="err">{err}</p>;
  if (!list) return <p className="muted">Loading your orders…</p>;
  if (!list.length) return <div className="empty"><p className="muted">You have not placed any orders yet.</p><Link className="btn dark" to="/shop">Start shopping</Link></div>;
  return list.map(o => (<div className="box" key={o.orderNo}>
    <div className="row2" style={{ justifyContent: 'space-between' }}><b>Order {o.orderNo}</b><span className="muted">{fdate(o.createdAt)}</span></div>
    <div className="steps" style={{ justifyContent: 'flex-start' }}>{o.status === 'cancelled' ? <span className="on" style={{ background: 'var(--red)' }}>Cancelled</span> : flow.map((s, i) => <span key={s} className={i <= flow.indexOf(o.status) ? 'on' : ''}>{s[0].toUpperCase() + s.slice(1)}</span>)}</div>
    {o.items.map((i, k) => <div className="row" key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '4px 0' }}><span>{i.name} ({i.variant}) × {i.qty}{i.shade && <> · <span className="dot" style={{ '--c': i.shade.hex }} /> {i.shade.name} {i.shade.custom && i.shade.code}</>}</span><span>{rupees(i.price * i.qty)}</span></div>)}
    <div className="row" style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--line)', marginTop: 8, paddingTop: 8, fontWeight: 700 }}><span>Total ({o.paymentMethod === 'cod' ? 'pay on delivery' : o.paymentStatus === 'paid' ? 'paid online' : 'payment pending'})</span><span>{rupees(o.total)}</span></div>
    <p className="muted" style={{ fontSize: 14, marginTop: 6 }}>Delivering to {o.customer.address}, {o.customer.city} {o.customer.pincode}</p>
  </div>));
}

function Profile() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({ name: user.name, email: user.email, address: user.address, city: user.city, state: user.state, pincode: user.pincode });
  const [msg, setMsg] = useState(null);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  async function save(e) { e.preventDefault(); setMsg(null); try { setUser(await api.uput('/me', f)); setMsg({ ok: 'Saved.' }); } catch (x) { setMsg({ err: x.message }); } }
  return (<form className="box form" onSubmit={save} style={{ maxWidth: 560 }}>
    <label>Mobile number<input value={'+91 ' + user.phone} disabled /></label>
    <label>Full name<input value={f.name} onChange={set('name')} autoComplete="name" /></label>
    <label>Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
    <b>Saved delivery address</b>
    <label>Address<textarea value={f.address} onChange={set('address')} autoComplete="street-address" /></label>
    <div className="cols2"><label>City<input value={f.city} onChange={set('city')} /></label><label>State<input value={f.state} onChange={set('state')} /></label></div>
    <label style={{ maxWidth: 220 }}>Pincode<input inputMode="numeric" maxLength={6} value={f.pincode} onChange={set('pincode')} /></label>
    {msg?.err && <p className="err" role="alert">{msg.err}</p>}{msg?.ok && <p className="ok" role="status">{msg.ok}</p>}
    <div><button className="btn dark">Save profile</button></div>
  </form>);
}

export default function Account() {
  const { user, ready, logout } = useAuth(); const nav = useNavigate();
  if (!ready) return <div className="wrap page"><p className="muted">Loading…</p></div>;
  if (!user) return <Navigate to="/login?next=/account" replace />;
  const cls = ({ isActive }) => isActive ? 'active' : '';
  return (<div className="wrap page">
    <h1>{user.name ? `Hello, ${user.name.split(' ')[0]}` : 'My account'}</h1>
    <div className="acctabs"><NavLink end to="/account" className={cls}>My orders</NavLink><NavLink to="/account/profile" className={cls}>Profile</NavLink><button className="link" onClick={() => { logout(); nav('/'); }}>Sign out</button></div>
    <Routes><Route index element={<Orders />} /><Route path="profile" element={<Profile />} /></Routes>
  </div>);
}
