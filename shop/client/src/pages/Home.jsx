import { Link } from 'react-router-dom';
import { Room } from '../Visuals.jsx';

export default function Home() {
  return (<>
    <section className="hero"><div className="wrap">
      <div className="txt">
        <h1>Sweetness, without the sugar.</h1>
        <p className="lead">Stevia-sweetened tea, coffee, fig rolls and chikki, plus natural paints. Order online from Abhivrudhi Herbals in Bangalore.</p>
        <div className="actions"><Link className="btn" to="/shop">Shop products</Link><Link className="btn ghost" to="/shop?c=paint">Choose paint colours</Link></div>
      </div>
      <div className="arches" aria-hidden="true">
        <div className="arch"><img src="/uploads/coffee-50g.jpg" alt="" /></div>
        <div className="arch"><img src="/uploads/tea-100g.jpg" alt="" /></div>
        <div className="arch"><img src="/uploads/no2sugar.jpg" alt="" /></div>
      </div>
    </div></section>
    <section className="strip"><div className="wrap">
      <div><b>1 teaspoon</b>makes 1 cup of tea or coffee</div>
      <div><b>2 cups</b>from every 5 g or 8 g sachet</div>
      <div><b>No sugar</b>to add. Just boil, add milk, sip.</div>
    </div></section>
    <section className="sec"><div className="wrap">
      <h2>Shop by type</h2>
      <div className="cats">
        <Link className="cat" to="/shop?c=tea-coffee"><h3>Tea and coffee</h3><p>Sugar free powders and sachets.</p></Link>
        <Link className="cat" to="/shop?c=sweeteners"><h3>Sweeteners</h3><p>Stevia drops and liquid.</p></Link>
        <Link className="cat" to="/shop?c=snacks"><h3>Sweets and snacks</h3><p>Fig rolls and chikki.</p></Link>
        <Link className="cat" to="/shop?c=spices"><h3>Spices and more</h3><p>Lakhadong turmeric and supari.</p></Link>
      </div>
    </div></section>
    <section className="sec promo"><div className="wrap">
      <div><h2>Try a colour on the wall before you buy</h2><p>Pick a natural paint, choose a shade, and see the room change. Then add it to your cart.</p><Link className="btn" to="/shop?c=paint">Choose paint colours</Link></div>
      <div style={{ borderRadius: 24, overflow: 'hidden', aspectRatio: '4/3' }}><Room hex="#2e8b8b" /></div>
    </div></section>
  </>);
}
