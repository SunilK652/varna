import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';

const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);
const load = () => { try { return JSON.parse(localStorage.getItem('cart') || '[]'); } catch { return []; } };

export function ShopProvider({ children }) {
  const [items, setItems] = useState(load);
  const [config, setConfig] = useState({ onlinePayments: false, shipping: { flat: 60, freeAbove: 500 } });
  const [toast, setToast] = useState('');
  useEffect(() => { try { localStorage.setItem('cart', JSON.stringify(items)); } catch {} }, [items]);
  useEffect(() => { api.get('/config').then(setConfig).catch(() => {}); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);

  const key = i => `${i.productId}|${i.variant}|${i.shade?.id || i.shade?.hex || ''}`;
  const add = (item) => {
    setItems(cur => {
      const k = key(item); const f = cur.find(x => key(x) === k);
      return f ? cur.map(x => key(x) === k ? { ...x, qty: Math.min(50, x.qty + item.qty) } : x) : [...cur, item];
    });
    setToast(`${item.name} added to cart`);
  };
  const setQty = (k, qty) => setItems(cur => cur.map(x => key(x) === k ? { ...x, qty: Math.max(1, Math.min(50, qty)) } : x));
  const remove = k => setItems(cur => cur.filter(x => key(x) !== k));
  const clear = () => setItems([]);
  const v = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const shipping = !items.length || subtotal >= config.shipping.freeAbove ? 0 : config.shipping.flat;
    return { items, add, setQty, remove, clear, key, config, subtotal, shipping, total: subtotal + shipping, count: items.reduce((s, i) => s + i.qty, 0), toast };
  }, [items, config, toast]);
  return <Ctx.Provider value={v}>{children}{toast && <div className="toast" role="status">{toast}<Link to="/cart" onClick={() => setToast('')}>View cart</Link></div>}</Ctx.Provider>;
}
