import { useParams, Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api, img, rupees } from '../api';
import { useShop } from '../cart.jsx';
import { Room } from '../Visuals.jsx';

export default function Product() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { add } = useShop();
  const [p, setP] = useState(null);
  const [shades, setShades] = useState([]);
  const [v, setV] = useState(null);
  const [shade, setShade] = useState(null);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState('');
  useEffect(() => {
    setP(null); setErr('');
    api.get('/products/' + slug).then(d => { setP(d); setV(d.variants.find(x => x.stock > 0) || d.variants[0]); if (d.type === 'paint') api.get('/shades').then(s => { setShades(s); setShade(s[0] || null); }); }).catch(e => setErr(e.message));
  }, [slug]);
  if (err) return <div className="wrap page"><p className="err">{err}</p><p style={{ marginTop: 16 }}><Link to="/shop">Back to shop</Link></p></div>;
  if (!p) return <div className="wrap page"><p className="muted">Loading…</p></div>;
  const paint = p.type === 'paint';
  const out = !v || v.stock <= 0;
  const item = () => ({ productId: p.id, name: p.name, image: p.image, variant: v.label, price: v.price, qty, shade: paint ? shade : null });
  return (<div className="wrap pdp">
    <div className="pic">{paint ? <Room hex={shade?.hex || '#dddddd'} /> : <img src={img(p.image)} alt={p.name} />}</div>
    <div>
      <p className="muted"><Link to="/shop">Shop</Link> / {p.category.replace('-', ' and ')}</p>
      <h1>{p.name}</h1>
      <div className="price">{rupees(v.price)}</div>
      <p className="desc">{p.description}</p>
      {p.variants.length > 1 || paint ? <div className="field"><b>Size</b><div className="pills">{p.variants.map(x => <button key={x.label} disabled={x.stock <= 0} aria-pressed={x.label === v.label} onClick={() => setV(x)}>{x.label}</button>)}</div></div> : <p className="muted" style={{ marginBottom: 18 }}>Size: {v.label}</p>}
      {paint && <div className="field"><b>Colour</b>
        <div className="swatches">{shades.map(s => <button key={s.id} className="sw" style={{ '--c': s.hex }} aria-label={s.name} aria-pressed={shade?.id === s.id} onClick={() => setShade(s)} />)}</div>
        {shade && <p className="shadename">{shade.name}<small>{shade.code}</small></p>}
        <p className="muted" style={{ fontSize: 14, marginTop: 6 }}>On-screen colours can differ from the painted wall. Test a small patch first.</p></div>}
      <div className="buy">
        <div className="qty" role="group" aria-label="Quantity"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Fewer">−</button><span>{qty}</span><button onClick={() => setQty(Math.min(Math.min(50, v.stock || 50), qty + 1))} aria-label="More">+</button></div>
        <button className="btn dark" disabled={out || (paint && !shade)} onClick={() => add(item())}>{out ? 'Sold out' : 'Add to cart'}</button>
        <button className="btn" disabled={out || (paint && !shade)} onClick={() => { add(item()); nav('/cart'); }}>Buy now</button>
      </div>
      {!out && v.stock <= 10 && <p className="muted" style={{ marginTop: 14 }}>Only {v.stock} left.</p>}
    </div>
  </div>);
}
