import { Link, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api, img, rupees } from '../api';
import { Tin } from '../Visuals.jsx';

const cats = [['all', 'All'], ['tea-coffee', 'Tea and coffee'], ['sweeteners', 'Sweeteners'], ['snacks', 'Sweets and snacks'], ['spices', 'Spices and more'], ['paint', 'Paints']];
export const priceText = p => { const ps = p.variants.map(v => v.price); const lo = Math.min(...ps); return ps.length > 1 && Math.max(...ps) !== lo ? 'From ' + rupees(lo) : rupees(lo); };
export const soldOut = p => p.variants.every(v => v.stock <= 0);

export default function Shop() {
  const [sp, setSp] = useSearchParams();
  const c = sp.get('c') || 'all';
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/products').then(setList).catch(e => setErr(e.message)); }, []);
  const shown = list?.filter(p => c === 'all' || p.category === c);
  return (<div className="wrap page">
    <h1>{c === 'paint' ? 'Natural paints' : 'Shop'}</h1>
    <div className="filters" role="group" aria-label="Filter products">
      {cats.map(([k, l]) => <button key={k} aria-pressed={c === k} onClick={() => setSp(k === 'all' ? {} : { c: k })}>{l}</button>)}
    </div>
    {err && <p className="err">{err}</p>}
    {!list && !err && <p className="muted">Loading products…</p>}
    {shown && !shown.length && <p className="muted">No products here yet.</p>}
    <div className="grid">
      {shown?.map(p => (
        <Link key={p.id} className="card" to={`/product/${p.slug}`}>
          <div className="ph">{p.image ? <img loading="lazy" src={img(p.image)} alt={p.name} /> : <Tin />}</div>
          <div><h3>{p.name}</h3><span className="pr">{priceText(p)}</span>{soldOut(p) && <span className="tag"> · Sold out</span>}{p.type === 'paint' && <div className="tag">Choose your colour</div>}</div>
        </Link>))}
    </div>
  </div>);
}
