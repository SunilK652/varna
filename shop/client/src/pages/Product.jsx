import { useParams, Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api, img, rupees } from '../api';
import { useShop } from '../cart.jsx';
import { Room, Bedroom, House } from '../Visuals.jsx';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s * 100, l * 100];
}
function hslToHex(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
  return '#' + f(0) + f(8) + f(4);
}
const scenes = [['room', 'Living room', Room], ['bed', 'Bedroom', Bedroom], ['house', 'Outside', House]];

export default function Product() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { add } = useShop();
  const [p, setP] = useState(null);
  const [shades, setShades] = useState([]);
  const [v, setV] = useState(null);
  const [shadeId, setShadeId] = useState(null);
  const [custom, setCustom] = useState(null); // hex string when mixing own colour
  const [hexText, setHexText] = useState('#3d6a8a');
  const [scene, setScene] = useState('room');
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState('');
  useEffect(() => {
    setP(null); setErr(''); setCustom(null);
    api.get('/products/' + slug).then(d => { setP(d); setV(d.variants.find(x => x.stock > 0) || d.variants[0]); if (d.type === 'paint') api.get('/shades').then(s => { setShades(s); setShadeId(s[0]?.id ?? null); }); }).catch(e => setErr(e.message));
  }, [slug]);
  useEffect(() => { document.body.classList.add('has-bar'); return () => document.body.classList.remove('has-bar'); }, []);
  if (err) return <div className="wrap page"><p className="err">{err}</p><p style={{ marginTop: 16 }}><Link to="/shop">Back to shop</Link></p></div>;
  if (!p) return <div className="wrap page"><p className="muted">Loading…</p></div>;
  const paint = p.type === 'paint';
  const out = !v || v.stock <= 0;
  const picked = shades.find(s => s.id === shadeId);
  const shade = !paint ? null : custom ? { id: null, custom: true, name: 'Custom colour', code: custom.toUpperCase(), hex: custom } : picked || null;
  const item = () => ({ productId: p.id, name: p.name, image: p.image, variant: v.label, price: v.price, qty, shade });
  const setHex = h => { setCustom(h); setHexText(h); };
  const onText = t => { setHexText(t); const x = t.startsWith('#') ? t : '#' + t; if (/^#[0-9a-fA-F]{6}$/.test(x)) setCustom(x.toLowerCase()); };
  const L = custom ? Math.round(hexToHsl(custom)[2]) : 50;
  const setL = l => { const [h, s] = hexToHsl(custom); setHex(hslToHex(h, s, l)); };
  const Scene = scenes.find(s => s[0] === scene)[2];

  return (<div className="wrap pdp">
    <div className={'pic' + (paint ? ' paintpic' : '')}>
      {paint ? <><Scene hex={shade?.hex || '#dddddd'} />
        <div className="scenes" role="tablist" aria-label="Preview room">{scenes.map(([k, l]) => <button key={k} role="tab" aria-selected={scene === k} onClick={() => setScene(k)}>{l}</button>)}</div></>
        : <img src={img(p.image)} alt={p.name} />}
    </div>
    <div>
      <p className="muted"><Link to="/shop">Shop</Link> / {p.category.replace('-', ' and ')}</p>
      <h1>{p.name}</h1>
      <div className="price">{rupees(v.price)}</div>
      <p className="desc">{p.description}</p>
      {p.variants.length > 1 || paint ? <div className="field"><b>Size</b><div className="pills">{p.variants.map(x => <button key={x.label} disabled={x.stock <= 0} aria-pressed={x.label === v.label} onClick={() => setV(x)}>{x.label}</button>)}</div></div> : <p className="muted" style={{ marginBottom: 18 }}>Size: {v.label}</p>}
      {paint && <div className="field"><b>Colour</b>
        <div className="swatches">
          {shades.map(s => <button key={s.id} className="sw" style={{ '--c': s.hex }} aria-label={s.name} aria-pressed={!custom && shadeId === s.id} onClick={() => { setCustom(null); setShadeId(s.id); }} />)}
          <button className="sw mix" aria-label="Mix your own colour" aria-pressed={!!custom} onClick={() => setHex(custom || '#3d6a8a')} title="Mix your own colour">+</button>
        </div>
        {custom ? <div className="mixer">
          <div className="row2"><input type="color" value={custom} onChange={e => setHex(e.target.value)} aria-label="Pick a colour" />
            <label className="hexin">Hex<input value={hexText} onChange={e => onText(e.target.value)} maxLength={7} spellCheck="false" /></label></div>
          <label className="lt">Lighter or darker<input type="range" min="12" max="92" value={L} onChange={e => setL(Number(e.target.value))} /></label>
          <p className="muted" style={{ fontSize: 14 }}>Your own colour is mixed to order. Check it on the preview before you buy.</p>
        </div> : picked && <p className="shadename">{picked.name}<small>{picked.code}</small></p>}
        <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>Screens show colours differently from a painted wall. Test a small patch first.</p></div>}
      <div className="buy">
        <div className="qty" role="group" aria-label="Quantity"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Fewer">−</button><span>{qty}</span><button onClick={() => setQty(Math.min(Math.min(50, v.stock || 50), qty + 1))} aria-label="More">+</button></div>
        <button className="btn dark" disabled={out || (paint && !shade)} onClick={() => add(item())}>{out ? 'Sold out' : 'Add to cart'}</button>
        <button className="btn" disabled={out || (paint && !shade)} onClick={() => { add(item()); nav('/cart'); }}>Buy now</button>
      </div>
      {!out && v.stock <= 10 && <p className="muted" style={{ marginTop: 14 }}>Only {v.stock} left.</p>}
    </div>
    <div className="buybar"><div><b>{rupees(v.price * qty)}</b><small>{v.label}{shade ? ' · ' + shade.name : ''}</small></div>
      <button className="btn dark" disabled={out || (paint && !shade)} onClick={() => add(item())}>{out ? 'Sold out' : 'Add to cart'}</button>
      <button className="btn" disabled={out || (paint && !shade)} onClick={() => { add(item()); nav('/cart'); }}>Buy now</button></div>
  </div>);
}
