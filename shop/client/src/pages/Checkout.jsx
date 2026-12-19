import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useShop } from '../cart.jsx';
import { api, rupees } from '../api';

function loadRazorpay() {
  return new Promise((res, rej) => {
    if (window.Razorpay) return res();
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load the payment window.')); document.body.appendChild(s);
  });
}

export default function Checkout() {
  const { items, subtotal, shipping, total, config, clear } = useShop();
  const nav = useNavigate();
  const { user, ready, setUser } = useAuth();
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', address: user?.address || '', city: user?.city || '', state: user?.state || 'Karnataka', pincode: user?.pincode || '' });
  const [save, setSave] = useState(true);
  const [method, setMethod] = useState('cod');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  useEffect(() => { document.body.classList.add('has-bar'); return () => document.body.classList.remove('has-bar'); }, []);
  if (!ready) return <div className="wrap page"><p className="muted">Loading…</p></div>;
  if (!user) return <Navigate to="/login?next=/checkout" replace />;
  if (!items.length) return <div className="wrap page empty"><h1>Your cart is empty</h1><Link className="btn dark" to="/shop">Shop products</Link></div>;

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = await api.upost('/orders', { customer: f, paymentMethod: method, items: items.map(i => ({ productId: i.productId, variant: i.variant, qty: i.qty, shadeId: i.shade?.id, customHex: i.shade?.custom ? i.shade.hex : undefined })) });
      const done = () => { clear(); if (save) api.uput('/me', { ...f }).then(setUser).catch(() => {}); nav(`/order/${r.orderNo}`, { state: { phone: user.phone } }); };
      if (r.razorpay) {
        await loadRazorpay();
        const rz = new window.Razorpay({
          key: r.razorpay.keyId, amount: r.razorpay.amount, currency: 'INR', order_id: r.razorpay.orderId, name: 'Abhivrudhi Herbals', description: `Order ${r.orderNo}`,
          prefill: { name: f.name, contact: user.phone, email: f.email },
          handler: async resp => { try { await api.post('/payments/verify', { orderNo: r.orderNo, ...resp }); done(); } catch (x) { setErr(x.message + ` Your order number is ${r.orderNo}. Call us if you were charged.`); setBusy(false); } },
          modal: { ondismiss: () => { setErr(`Payment was not completed. Your order ${r.orderNo} is saved. Call us on 94480 41257 to finish paying, or place a new order.`); setBusy(false); } }
        });
        rz.open();
      } else done();
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  return (<div className="wrap page">
    <h1>Checkout</h1>
    <form id="checkout" className="two" onSubmit={submit}>
      <div className="form">
        <label>Full name<input required value={f.name} onChange={set('name')} autoComplete="name" /></label>
        <div className="cols2">
          <label>Mobile (verified)<input value={'+91 ' + user.phone} disabled /></label>
          <label>Email (optional)<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        </div>
        <label>Address<textarea required value={f.address} onChange={set('address')} autoComplete="street-address" placeholder="House number, street, area" /></label>
        <div className="cols2">
          <label>City<input required value={f.city} onChange={set('city')} autoComplete="address-level2" /></label>
          <label>State<input required value={f.state} onChange={set('state')} autoComplete="address-level1" /></label>
        </div>
        <label style={{ maxWidth: 220 }}>Pincode<input required inputMode="numeric" maxLength={6} value={f.pincode} onChange={set('pincode')} autoComplete="postal-code" /></label>
        <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 500 }}><input type="checkbox" style={{ width: 'auto' }} checked={save} onChange={e => setSave(e.target.checked)} />Save this address to my profile</label>
        <b style={{ marginTop: 8 }}>Payment</b>
        <div className="paybox">
          <label><input type="radio" name="pay" checked={method === 'cod'} onChange={() => setMethod('cod')} />Cash on delivery</label>
          <label className={config.onlinePayments ? '' : 'off'}><input type="radio" name="pay" disabled={!config.onlinePayments} checked={method === 'online'} onChange={() => setMethod('online')} />UPI, cards and net banking{!config.onlinePayments && <span className="muted"> (coming soon)</span>}</label>
        </div>
        {err && <p className="err" role="alert">{err}</p>}
      </div>
      <aside className="sum">
        <h2>Your order</h2>
        {items.map(i => <div className="row" key={i.productId + i.variant + (i.shade?.id || i.shade?.hex || '')}><span>{i.name} ({i.variant}{i.shade ? ', ' + i.shade.name : ''}) × {i.qty}</span><span>{rupees(i.price * i.qty)}</span></div>)}
        <div className="row" style={{ borderTop: '1px solid var(--line)', marginTop: 8 }}><span>Shipping</span><span>{shipping ? rupees(shipping) : 'Free'}</span></div>
        <div className="row tot"><span>Total</span><span>{rupees(total)}</span></div>
        <button className="btn dark" disabled={busy}>{busy ? 'Placing order…' : method === 'online' ? 'Pay ' + rupees(total) : 'Place order'}</button>
      </aside>
    </form>
    <div className="buybar"><div><b>{rupees(total)}</b><small>{shipping ? 'incl. shipping' : 'free shipping'}</small></div>
      <button className="btn dark" form="checkout" disabled={busy}>{busy ? 'Placing order…' : method === 'online' ? 'Pay now' : 'Place order'}</button></div>
  </div>);
}
