import { Link } from 'react-router-dom';
import { useShop } from '../cart.jsx';
import { img, rupees } from '../api';
import { Tin } from '../Visuals.jsx';

export default function Cart() {
  const { items, setQty, remove, key, subtotal, shipping, total, config } = useShop();
  if (!items.length) return <div className="wrap page empty"><h1>Your cart is empty</h1><p className="muted">Add some products to get started.</p><Link className="btn dark" to="/shop">Shop products</Link></div>;
  return (<div className="wrap page">
    <h1>Your cart</h1>
    <div className="two">
      <div>
        {items.map(i => { const k = key(i); return (
          <div className="line" key={k}>
            <div className="t">{i.image ? <img src={img(i.image)} alt="" /> : <Tin hex={i.shade?.hex} />}</div>
            <div><h3>{i.name}</h3><div className="sub"><span>{i.variant}</span>{i.shade && <><span className="dot" style={{ '--c': i.shade.hex }} /><span>{i.shade.name}</span></>}</div><div className="sub">{rupees(i.price)} each</div></div>
            <div className="r"><b>{rupees(i.price * i.qty)}</b>
              <div className="qty" role="group" aria-label="Quantity"><button onClick={() => setQty(k, i.qty - 1)} aria-label="Fewer">−</button><span>{i.qty}</span><button onClick={() => setQty(k, i.qty + 1)} aria-label="More">+</button></div>
              <button className="link" onClick={() => remove(k)}>Remove</button></div>
          </div>); })}
      </div>
      <aside className="sum">
        <h2>Order summary</h2>
        <div className="row"><span>Subtotal</span><span>{rupees(subtotal)}</span></div>
        <div className="row"><span>Shipping</span><span>{shipping ? rupees(shipping) : 'Free'}</span></div>
        {shipping > 0 && <p className="muted" style={{ fontSize: 14 }}>Free shipping above {rupees(config.shipping.freeAbove)}. Add {rupees(config.shipping.freeAbove - subtotal)} more.</p>}
        <div className="row tot"><span>Total</span><span>{rupees(total)}</span></div>
        <Link className="btn dark" to="/checkout">Checkout</Link>
        <p className="muted" style={{ fontSize: 14, marginTop: 10, textAlign: 'center' }}>You will sign in with your mobile number at the next step.</p>
      </aside>
    </div>
  </div>);
}
