import { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Navigate, useNavigate, useParams, Link } from 'react-router-dom';
import { api, img, rupees, token } from '../api';

const Err = ({ e }) => e ? <p className="err" role="alert" style={{ margin: '10px 0' }}>{e}</p> : null;
function useLoad(fn, deps = []) {
  const [d, setD] = useState(null); const [e, setE] = useState('');
  const nav = useNavigate();
  const reload = () => fn().then(setD).catch(x => { if (x.status === 401) { token.clear(); nav('/admin/login'); } else setE(x.message); });
  useEffect(() => { reload(); }, deps);
  return [d, e, reload];
}

function Login() {
  const nav = useNavigate(); const [f, setF] = useState({ email: '', password: '' }); const [e, setE] = useState('');
  async function go(ev) { ev.preventDefault(); setE(''); try { const r = await api.post('/admin/login', f); token.set(r.token); nav('/admin'); } catch (x) { setE(x.message); } }
  return (<div className="adm"><form className="login form" onSubmit={go}>
    <h1>Admin sign in</h1><p className="muted">Abhivrudhi Herbals shop</p>
    <label>Email<input type="email" required value={f.email} onChange={x => setF({ ...f, email: x.target.value })} autoComplete="username" /></label>
    <label>Password<input type="password" required value={f.password} onChange={x => setF({ ...f, password: x.target.value })} autoComplete="current-password" /></label>
    <Err e={e} /><button className="btn dark">Sign in</button>
  </form></div>);
}

function Shell({ children }) {
  const nav = useNavigate();
  if (!token.get()) return <Navigate to="/admin/login" replace />;
  const l = ({ isActive }) => isActive ? 'active' : '';
  return (<div className="adm"><header><div className="wrap">
    <b>AHPL Admin</b>
    <NavLink end to="/admin" className={l}>Dashboard</NavLink><NavLink to="/admin/orders" className={l}>Orders</NavLink><NavLink to="/admin/products" className={l}>Products</NavLink><NavLink to="/admin/shades" className={l}>Paint shades</NavLink><NavLink to="/admin/settings" className={l}>Settings</NavLink><a href="/" target="_blank" rel="noreferrer">View shop</a>
    <button onClick={() => { token.clear(); nav('/admin/login'); }}>Sign out</button>
  </div></header><main><div className="wrap">{children}</div></main>
  <nav className="admtab" aria-label="Admin"><NavLink end to="/admin" className={l}>Dashboard</NavLink><NavLink to="/admin/orders" className={l}>Orders</NavLink><NavLink to="/admin/products" className={l}>Products</NavLink><NavLink to="/admin/shades" className={l}>Shades</NavLink><NavLink to="/admin/settings" className={l}>Settings</NavLink></nav></div>);
}

function Dashboard() {
  const [s, e] = useLoad(() => api.aget('/admin/stats')); const [o] = useLoad(() => api.aget('/admin/orders'));
  return (<><h1>Dashboard</h1><Err e={e} />
    {s && <div className="tiles"><div className="tile"><b>{s.orders}</b><span>Total orders</span></div><div className="tile"><b>{s.newOrders}</b><span>New orders to confirm</span></div><div className="tile"><b>{rupees(s.revenue)}</b><span>Revenue (paid or COD, not cancelled)</span></div><div className="tile"><b>{s.products}</b><span>Products</span></div></div>}
    {s?.lowStock.length > 0 && <div className="box"><h2>Low stock</h2><ul style={{ paddingLeft: 20 }}>{s.lowStock.map((x, i) => <li key={i}><Link to={`/admin/products/${x.id}`}>{x.name}</Link> ({x.variant}): {x.stock} left</li>)}</ul></div>}
    <div className="box"><h2>Latest orders</h2><OrdersTable orders={o?.slice(0, 5)} /></div></>);
}

function OrdersTable({ orders }) {
  if (!orders) return <p className="muted">Loading…</p>;
  if (!orders.length) return <p className="muted">No orders yet.</p>;
  return (<div className="tblwrap"><table className="tbl stack"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>
    {orders.map(o => <tr key={o.id}><td data-l="Order"><Link to="/admin/orders">{o.order_no}</Link><div className="muted" style={{ fontSize: 13 }}>{o.created_at}</div></td><td data-l="Customer">{o.customer.name}<div className="muted" style={{ fontSize: 13 }}>{o.customer.phone}</div></td><td data-l="Total">{rupees(o.total)}</td><td data-l="Payment"><span className={'chip ' + o.payment_status}>{o.payment_method.toUpperCase()} · {o.payment_status}</span></td><td data-l="Status"><span className={'chip ' + o.status}>{o.status}</span></td></tr>)}
  </tbody></table></div>);
}

function Orders() {
  const [orders, e, reload] = useLoad(() => api.aget('/admin/orders')); const [msg, setMsg] = useState('');
  const upd = async (o, patch) => { try { await api.aput('/admin/orders/' + o.id, { status: o.status, paymentStatus: o.payment_status, note: o.note, ...patch }); setMsg(''); reload(); } catch (x) { setMsg(x.message); } };
  return (<><h1>Orders</h1><Err e={e || msg} />
    {orders?.length === 0 && <p className="muted">No orders yet.</p>}
    {orders?.map(o => <div className="box" key={o.id}>
      <div className="row2" style={{ justifyContent: 'space-between' }}><h2 style={{ margin: 0 }}>{o.order_no}</h2><span className="muted">{o.created_at} UTC</span></div>
      <p style={{ margin: '8px 0' }}><b>{o.customer.name}</b> · {o.customer.phone}{o.customer.email && ' · ' + o.customer.email}<br />{o.customer.address}, {o.customer.city}, {o.customer.state} {o.customer.pincode}</p>
      <ul style={{ paddingLeft: 20, margin: '8px 0' }}>{o.items.map((i, k) => <li key={k}>{i.name} ({i.variant}) × {i.qty}{i.shade && <> · colour <span className="dot" style={{ '--c': i.shade.hex }} /> {i.shade.name} {i.shade.code}</>}</li>)}</ul>
      <p><b>{rupees(o.total)}</b> <span className="muted">(items {rupees(o.subtotal)} + shipping {rupees(o.shipping)})</span></p>
      <div className="row2" style={{ marginTop: 10 }}>
        <label>Status <select value={o.status} onChange={x => upd(o, { status: x.target.value })}>{['new', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Payment <select value={o.payment_status} onChange={x => upd(o, { paymentStatus: x.target.value })}>{['pending', 'paid', 'failed'].map(s => <option key={s}>{s}</option>)}</select></label>
        <span className="chip">{o.payment_method.toUpperCase()}</span>
      </div>
      <NoteBox o={o} save={note => upd(o, { note })} />
    </div>)}</>);
}
function NoteBox({ o, save }) { const [n, setN] = useState(o.note || ''); return <div className="row2" style={{ marginTop: 10 }}><input style={{ flex: 1, minWidth: 200, padding: 10, borderRadius: 10, border: '1.5px solid var(--line)' }} placeholder="Internal note, e.g. courier and tracking number" value={n} onChange={x => setN(x.target.value)} /><button className="btn sm dark" onClick={() => save(n)}>Save note</button></div>; }

function Products() {
  const [list, e, reload] = useLoad(() => api.aget('/admin/products'));
  const del = async p => { if (confirm(`Delete ${p.name}? This cannot be undone.`)) { await api.adel('/admin/products/' + p.id); reload(); } };
  return (<><div className="row2" style={{ justifyContent: 'space-between' }}><h1>Products</h1><Link className="btn dark" to="/admin/products/new">Add product</Link></div><Err e={e} />
    <div className="box tblwrap"><table className="tbl stack"><thead><tr><th></th><th>Name</th><th>Type</th><th>Sizes and stock</th><th>Status</th><th></th></tr></thead><tbody>
      {list?.map(p => <tr key={p.id}><td data-l="" className="imgc">{p.image ? <img className="thumb" src={img(p.image)} alt="" /> : <div className="thumb" />}</td><td data-l="Name"><b>{p.name}</b><div className="muted" style={{ fontSize: 13 }}>{p.category}</div></td><td data-l="Type">{p.type}</td><td data-l="Sizes">{p.variants.map(v => <div key={v.label}>{v.label}: {rupees(v.price)} · {v.stock} in stock</div>)}</td><td data-l="Status"><span className={'chip ' + (p.active ? 'delivered' : 'cancelled')}>{p.active ? 'Live' : 'Hidden'}</span></td><td data-l=""><div className="row2"><Link className="btn sm dark" to={`/admin/products/${p.id}`}>Edit</Link><button className="btn sm danger" onClick={() => del(p)}>Delete</button></div></td></tr>)}
    </tbody></table></div></>);
}

const cats = ['tea-coffee', 'sweeteners', 'snacks', 'spices', 'paint', 'other'];
function ProductForm() {
  const { id } = useParams(); const nav = useNavigate();
  const blank = { name: '', category: 'tea-coffee', type: 'standard', description: '', image: '', active: true, variants: [{ label: '', price: '', stock: 0 }] };
  const [f, setF] = useState(id === 'new' ? blank : null); const [e, setE] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (id !== 'new') api.aget('/admin/products').then(l => setF(l.find(p => p.id === Number(id)) || blank)).catch(x => setE(x.message)); }, [id]);
  if (!f) return <p className="muted">Loading…</p>;
  const set = k => x => setF({ ...f, [k]: x.target.type === 'checkbox' ? x.target.checked : x.target.value });
  const setV = (i, k, val) => setF({ ...f, variants: f.variants.map((v, j) => j === i ? { ...v, [k]: val } : v) });
  async function up(ev) { const file = ev.target.files[0]; if (!file) return; const fd = new FormData(); fd.append('image', file); try { const r = await api.apost('/admin/upload', fd); setF({ ...f, image: r.image }); setE(''); } catch (x) { setE(x.message); } }
  async function save(ev) { ev.preventDefault(); setE(''); setBusy(true); try { id === 'new' ? await api.apost('/admin/products', f) : await api.aput('/admin/products/' + id, f); nav('/admin/products'); } catch (x) { setE(x.message); setBusy(false); } }
  return (<><h1>{id === 'new' ? 'Add product' : 'Edit product'}</h1>
    <form className="box form" onSubmit={save} style={{ maxWidth: 720 }}>
      <label>Name<input required value={f.name} onChange={set('name')} /></label>
      <div className="cols2"><label>Category<select value={f.category} onChange={set('category')}>{cats.map(c => <option key={c}>{c}</option>)}</select></label>
        <label>Type<select value={f.type} onChange={set('type')}><option value="standard">Standard product</option><option value="paint">Paint (customer picks a colour)</option></select></label></div>
      <label>Description<textarea value={f.description} onChange={set('description')} /></label>
      <label>Photo (JPG, PNG or WebP, up to 3 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={up} /></label>
      {f.image && <img src={img(f.image)} alt="" style={{ width: 120, borderRadius: 12 }} />}
      <b>Sizes, prices and stock</b>
      {f.variants.map((v, i) => <div className="vrow" key={i}>
        <input placeholder="Size, e.g. 100 g" value={v.label} onChange={x => setV(i, 'label', x.target.value)} aria-label="Size" />
        <input type="number" min="0" placeholder="Price ₹" value={v.price} onChange={x => setV(i, 'price', x.target.value)} aria-label="Price" />
        <input type="number" min="0" placeholder="Stock" value={v.stock} onChange={x => setV(i, 'stock', x.target.value)} aria-label="Stock" />
        <button type="button" className="btn sm ghost" onClick={() => setF({ ...f, variants: f.variants.filter((_, j) => j !== i) })} disabled={f.variants.length === 1}>Remove</button></div>)}
      <div><button type="button" className="btn sm ghost" onClick={() => setF({ ...f, variants: [...f.variants, { label: '', price: '', stock: 0 }] })}>Add size</button></div>
      <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}><input type="checkbox" style={{ width: 'auto' }} checked={f.active} onChange={set('active')} />Show in the shop</label>
      <Err e={e} />
      <div className="row2"><button className="btn dark" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button><Link className="btn ghost" to="/admin/products">Cancel</Link></div>
    </form></>);
}

function Shades() {
  const [list, e, reload] = useLoad(() => api.aget('/admin/shades')); const [n, setN] = useState({ name: '', code: '', hex: '#3d4a7a' }); const [m, setM] = useState('');
  const add = async ev => { ev.preventDefault(); try { await api.apost('/admin/shades', n); setN({ name: '', code: '', hex: '#3d4a7a' }); setM(''); reload(); } catch (x) { setM(x.message); } };
  const patch = async (s, p) => { try { await api.aput('/admin/shades/' + s.id, { ...s, ...p }); reload(); } catch (x) { setM(x.message); } };
  return (<><h1>Paint shades</h1><Err e={e || m} />
    <form className="box form" onSubmit={add} style={{ maxWidth: 620 }}><h2>Add a shade</h2>
      <div className="cols2"><label>Name<input required value={n.name} onChange={x => setN({ ...n, name: x.target.value })} /></label><label>Code<input value={n.code} onChange={x => setN({ ...n, code: x.target.value })} placeholder="VR 214" /></label></div>
      <label>Colour<input type="color" value={n.hex} onChange={x => setN({ ...n, hex: x.target.value })} style={{ height: 48, padding: 4 }} /></label><div><button className="btn dark">Add shade</button></div></form>
    <div className="box tblwrap"><table className="tbl stack"><thead><tr><th>Colour</th><th>Name</th><th>Code</th><th>Shown</th><th></th></tr></thead><tbody>
      {list?.map(s => <tr key={s.id}><td data-l="Colour"><span className="dot" style={{ '--c': s.hex, width: 28, height: 28 }} /> <span className="muted">{s.hex}</span></td><td data-l="Name">{s.name}</td><td data-l="Code">{s.code}</td><td data-l="Shown"><input type="checkbox" checked={s.active} onChange={x => patch(s, { active: x.target.checked })} aria-label={`Show ${s.name}`} /></td><td data-l=""><button className="btn sm danger" onClick={async () => { if (confirm(`Delete ${s.name}?`)) { await api.adel('/admin/shades/' + s.id); reload(); } }}>Delete</button></td></tr>)}
    </tbody></table></div></>);
}

function Settings() {
  const [s, e] = useLoad(() => api.aget('/admin/settings')); const [f, setF] = useState(null); const [m, setM] = useState('');
  useEffect(() => { if (s) setF(s.shipping); }, [s]);
  const save = async ev => { ev.preventDefault(); try { await api.aput('/admin/settings', { shipping: f }); setM('Saved.'); } catch (x) { setM(x.message); } };
  return (<><h1>Settings</h1><Err e={e} />{f && <form className="box form" onSubmit={save} style={{ maxWidth: 480 }}><h2>Shipping</h2>
    <label>Flat shipping fee (₹)<input type="number" min="0" value={f.flat} onChange={x => setF({ ...f, flat: x.target.value })} /></label>
    <label>Free shipping above (₹)<input type="number" min="0" value={f.freeAbove} onChange={x => setF({ ...f, freeAbove: x.target.value })} /></label>
    {m && <p className={m === 'Saved.' ? 'ok' : 'err'}>{m}</p>}<div><button className="btn dark">Save</button></div></form>}</>);
}

export default function AdminApp() {
  return (<Routes>
    <Route path="login" element={<Login />} />
    <Route path="*" element={<Shell><Routes>
      <Route index element={<Dashboard />} /><Route path="orders" element={<Orders />} /><Route path="products" element={<Products />} /><Route path="products/:id" element={<ProductForm />} /><Route path="shades" element={<Shades />} /><Route path="settings" element={<Settings />} />
    </Routes></Shell>} />
  </Routes>);
}
