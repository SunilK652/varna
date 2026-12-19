import { Routes, Route, NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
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

function ScrollTop() { const { pathname } = useLocation(); useEffect(() => { window.scrollTo(0, 0); }, [pathname]); return null; }

function Layout() {
  const { count } = useShop();
  const { user } = useAuth();
  const links = [['/', 'Home', true], ['/shop', 'Shop'], ['/shop?c=paint', 'Paints'], ['/track', 'Track order']];
  const nav = links.map(([to, label, end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive && (to !== '/shop' || !location.search) && (to !== '/shop?c=paint' || location.search.includes('paint')) ? 'active' : '')}>{label}</NavLink>);
  return (<>
    <header className="nav"><div className="wrap">
      <Link className="logo" to="/"><b>AHPL</b><span>Abhivrudhi Herbals</span></Link>
      <nav>{nav}</nav>
      <Link className="acct" to={user ? '/account' : '/login'}>{user ? (user.name ? user.name.split(' ')[0] : 'Account') : 'Sign in'}</Link>
      <Link className="cartbtn" to="/cart" aria-label={`Cart, ${count} items`}>Cart <i>{count}</i></Link>
    </div></header>
    <div className="mnav">{nav}</div>
    <Outlet />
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
