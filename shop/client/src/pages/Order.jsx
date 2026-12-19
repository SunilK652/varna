import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, rupees } from '../api';

const flow = ['new', 'confirmed', 'packed', 'shipped', 'delivered'];
function OrderView({ o }) {
  const idx = flow.indexOf(o.status);
  return (<div style={{ textAlign: 'left' }}>
    <div className="steps">{o.status === 'cancelled' ? <span className="on" style={{ background: 'var(--red)' }}>Cancelled</span> : flow.map((s, i) => <span key={s} className={i <= idx ? 'on' : ''}>{s[0].toUpperCase() + s.slice(1)}</span>)}</div>
    <div className="sum" style={{ position: 'static' }}>
      {o.items.map((i, k) => <div className="row" key={k}><span>{i.name} ({i.variant}{i.shade ? ', ' + i.shade.name : ''}) × {i.qty}</span><span>{rupees(i.price * i.qty)}</span></div>)}
      <div className="row"><span>Shipping</span><span>{o.shipping ? rupees(o.shipping) : 'Free'}</span></div>
      <div className="row tot"><span>Total</span><span>{rupees(o.total)}</span></div>
      <p className="muted" style={{ marginTop: 10 }}>{o.paymentMethod === 'cod' ? 'Pay on delivery' : o.paymentStatus === 'paid' ? 'Paid online' : 'Payment pending'}</p>
    </div></div>);
}

export function Success() {
  const { no } = useParams(); const { state } = useLocation();
  const [o, setO] = useState(null);
  useEffect(() => { if (state?.phone) api.get(`/orders/track?orderNo=${no}&phone=${state.phone}`).then(setO).catch(() => {}); }, [no]);
  return (<div className="wrap page"><div className="success">
    <span className="badge">Order placed</span>
    <h1 style={{ marginTop: 14 }}>Thank you for your order</h1>
    <p className="muted">Your order number is <b>{no}</b>. Save it to track your order. We will call you to confirm.</p>
    {o && <div style={{ marginTop: 20 }}><OrderView o={o} /></div>}
    <p style={{ marginTop: 24 }}><Link className="btn dark" to="/shop">Keep shopping</Link></p>
  </div></div>);
}

export function Track() {
  const [sp] = useSearchParams();
  const [f, setF] = useState({ orderNo: sp.get('no') || '', phone: '' });
  const [o, setO] = useState(null); const [err, setErr] = useState('');
  async function go(e) { e.preventDefault(); setErr(''); setO(null); try { setO(await api.get(`/orders/track?orderNo=${encodeURIComponent(f.orderNo.trim())}&phone=${encodeURIComponent(f.phone)}`)); } catch (x) { setErr(x.message); } }
  return (<div className="wrap page"><div style={{ maxWidth: 560 }}>
    <h1>Track your order</h1>
    <form className="form" onSubmit={go}>
      <label>Order number<input required value={f.orderNo} onChange={e => setF({ ...f, orderNo: e.target.value })} placeholder="AH..." /></label>
      <label>Phone used for the order<input required inputMode="numeric" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></label>
      <button className="btn dark">Track order</button>
    </form>
    {err && <p className="err" style={{ marginTop: 16 }}>{err}</p>}
    {o && <div style={{ marginTop: 24 }}><OrderView o={o} /></div>}
  </div></div>);
}
