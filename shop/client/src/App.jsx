import { Routes, Route, NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useShop } from './cart.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import { Success, Track } from './pages/Order.jsx';
import Login from './pages/Login.jsx';
import Account from './pages/Account.jsx';
import { useAuth } from './auth.jsx';
import AdminApp from './admin/AdminApp.jsx';

function InstallPrompt() {
  const [ev, setEv] = useState(null); const [ios, setIos] = useState(false); const [hide, setHide] = useState(true);
  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    let dismissed = false; try { dismissed = Date.now() - Number(localStorage.getItem('installDismissed') || 0) < 14 * 864e5; } catch {}
    if (standalone || dismissed) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
    if (isIos) { setIos(true); setHide(false); }
    const on = e => { e.preventDefault(); setEv(e); setHide(false); };
    window.addEventListener('beforeinstallprompt', on);
    window.addEventListener('appinstalled', () => setHide(true));
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);
  if (hide || (!ev && !ios)) return null;
  const close = () => { setHide(true); try { localStorage.setItem('installDismissed', String(Date.now())); } catch {} };
  return (<div className="install" role="dialog" aria-label="Install the app">
    <img src="/icons/icon-192.png" alt="" width="44" height="44" />
    <div><b>Add the shop to your home screen</b><small>{ios ? 'Tap the Share button, then "Add to Home Screen".' : 'Open it like an app, with one tap.'}</small></div>
    {ev && <button className="btn sm" onClick={async () => { ev.prompt(); await ev.userChoice.catch(() => {}); setEv(null); setHide(true); }}>Install</button>}
    <button className="x" onClick={close} aria-label="Not now">×</button>
  </div>);
}

function ScrollTop() { const { pathname } = useLocation(); useEffect(() => { window.scrollTo(0, 0); }, [pathname]); return null; }

const Ic = { home: 'M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z', shop: 'M4 7h16l-1.5 12a1 1 0 01-1 .9H6.5a1 1 0 01-1-.9zM9 7a3 3 0 016 0', paint: 'M4 4h13a2 2 0 012 2v3a2 2 0 01-2 2H4zM11 11v3a2 2 0 002 2v4a1 1 0 001 1h1a1 1 0 001-1v-4a2 2 0 002-2v-1', cart: 'M3 4h2l2.5 11h10L20 7H6.5M9 20a1 1 0 100 .01M17 20a1 1 0 100 .01', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' };
function TabBar() {
  const { count } = useShop(); const { user } = useAuth();
  const tabs = [['/', 'Home', 'home', true], ['/shop', 'Shop', 'shop'], ['/shop?c=paint', 'Paints', 'paint'], ['/cart', 'Cart', 'cart'], [user ? '/account' : '/login', user ? 'Account' : 'Sign in', 'user']];
  const loc = useLocation();
  const on = to => to === '/' ? loc.pathname === '/' : to.includes('?c=paint') ? loc.pathname === '/shop' && loc.search.includes('paint') : to === '/shop' ? loc.pathname === '/shop' && !loc.search.includes('paint') : loc.pathname.startsWith(to.split('?')[0]) || (to === '/login' && loc.pathname === '/login');
  return (<nav className="tabbar" aria-label="Main">{tabs.map(([to, label, ic]) => (
    <Link key={label} to={to} className={on(to) ? 'on' : ''} aria-current={on(to) ? 'page' : undefined}>
      <span className="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={Ic[ic]} /></svg>{ic === 'cart' && count > 0 && <i>{count}</i>}</span>{label}</Link>))}</nav>);
}

function Layout() {
  const { count } = useShop();
  const { user } = useAuth();
  const links = [['/', 'Home', true], ['/shop', 'Shop'], ['/shop?c=paint', 'Paints'], ['/track', 'Track order']];
  const nav = links.map(([to, label, end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive && (to !== '/shop' || !location.search) && (to !== '/shop?c=paint' || location.search.includes('paint')) ? 'active' : '')}>{label}</NavLink>);
  return (<>
    <header className="nav"><div className="wrap">
      <Link className="logo" to="/"><b>AHPL</b><span>Abhivrudhi Herbals</span></Link>
      <nav>{nav}</nav>
      <a className="call" href="tel:+919448041257" aria-label="Call customer care"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" /></svg></a>
      <Link className="acct" to={user ? '/account' : '/login'}>{user ? (user.name ? user.name.split(' ')[0] : 'Account') : 'Sign in'}</Link>
      <Link className="cartbtn" to="/cart" aria-label={`Cart, ${count} items`}>Cart <i>{count}</i></Link>
    </div></header>
    <Outlet />
    <TabBar />
    <InstallPrompt />
    <footer className="site"><div className="wrap"><span>© 2026 Abhivrudhi Herbals Pvt. Ltd., Bangalore 560 061. FSSAI Lic. 11217313000078</span><span>Customer care <a href="tel:+919448041257">94480 41257</a></span></div></footer>
  </>);
}

export default function App() {
  return (<>
    <ScrollTop />
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:slug" element={<Product />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order/:no" element={<Success />} />
        <Route path="login" element={<Login />} />
        <Route path="account/*" element={<Account />} />
        <Route path="track" element={<Track />} />
        <Route path="*" element={<div className="wrap page"><h1>Page not found</h1><Link className="btn dark" to="/">Go to home</Link></div>} />
      </Route>
      <Route path="admin/*" element={<AdminApp />} />
    </Routes>
  </>);
}
