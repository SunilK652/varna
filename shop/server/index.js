import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, getSetting, setSetting } from './db.js';
import { seed } from './seed.js';
import { mount as mountAuth, requireUser } from './auth.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const PROD = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET || (PROD ? null : 'dev-secret-change-me');
if (!JWT_SECRET) { console.error('Set JWT_SECRET in production.'); process.exit(1); }
if (PROD && (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD === 'admin123')) { console.error('Set a strong ADMIN_PASSWORD in production.'); process.exit(1); }
seed();

const KEY_ID = process.env.RAZORPAY_KEY_ID, KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const online = !!(KEY_ID && KEY_SECRET);
let razorpay = null;
if (online) { const { default: Razorpay } = await import('razorpay'); razorpay = new Razorpay({ key_id: KEY_ID, key_secret: KEY_SECRET }); }

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'", 'https://checkout.razorpay.com'], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:'], frameSrc: ['https://api.razorpay.com'], connectSrc: ["'self'", 'https://lumberjack.razorpay.com', 'https://api.razorpay.com'] } } }));
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '100kb' }));
mountAuth(app);

const uploads = path.join(dir, 'uploads');
fs.mkdirSync(uploads, { recursive: true });
app.use('/uploads', express.static(uploads, { maxAge: '7d' }));

const parseP = r => ({ ...r, variants: JSON.parse(r.variants), active: !!r.active });
const money = n => Math.round(Number(n));
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);

// ---------- public ----------
app.get('/api/config', (_req, res) => res.json({ onlinePayments: online, razorpayKeyId: online ? KEY_ID : null, shipping: getSetting('shipping', { flat: 60, freeAbove: 500 }) }));
app.get('/api/products', (_req, res) => res.json(db.prepare('SELECT * FROM products WHERE active=1 ORDER BY id').all().map(parseP)));
app.get('/api/products/:slug', (req, res) => { const r = db.prepare('SELECT * FROM products WHERE slug=? AND active=1').get(req.params.slug); r ? res.json(parseP(r)) : bad(res, 'Product not found', 404); });
app.get('/api/shades', (_req, res) => res.json(db.prepare('SELECT id,name,code,hex FROM shades WHERE active=1 ORDER BY id').all()));

const orderLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

function orderNo() { return 'AH' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(2).toString('hex').toUpperCase(); }

app.post('/api/orders', orderLimiter, requireUser, async (req, res) => {
  const b = req.body || {};
  const c = b.customer || {};
  const customer = { name: str(c.name, 80), phone: req.user.phone, email: str(c.email, 120), address: str(c.address, 300), city: str(c.city, 80), state: str(c.state, 80), pincode: str(c.pincode, 6) };
  if (customer.name.length < 2) return bad(res, 'Enter your name.');
  if (!/^\d{10}$/.test(customer.phone.slice(-10)) || customer.phone.length < 10) return bad(res, 'Enter a 10-digit phone number.');
  if (customer.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email)) return bad(res, 'Enter a valid email or leave it empty.');
  if (customer.address.length < 6 || !customer.city || !customer.state) return bad(res, 'Enter your full address, city and state.');
  if (!/^\d{6}$/.test(customer.pincode)) return bad(res, 'Enter a 6-digit pincode.');
  const method = b.paymentMethod === 'online' ? 'online' : 'cod';
  if (method === 'online' && !online) return bad(res, 'Online payment is not available yet. Choose cash on delivery.');
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 40) return bad(res, 'Your cart is empty.');

  const lines = [];
  for (const it of b.items) {
    const p = db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(Number(it.productId));
    if (!p) return bad(res, 'A product in your cart is no longer available.');
    const variants = JSON.parse(p.variants);
    const v = variants.find(x => x.label === it.variant);
    if (!v) return bad(res, `Choose a size for ${p.name}.`);
    const qty = Math.floor(Number(it.qty));
    if (!(qty >= 1 && qty <= 50)) return bad(res, 'Quantity must be between 1 and 50.');
    let shade = null;
    if (p.type === 'paint') {
      if (/^#[0-9a-fA-F]{6}$/.test(String(it.customHex || ''))) {
        const hx = String(it.customHex).toLowerCase();
        shade = { id: null, name: 'Custom colour', code: hx.toUpperCase(), hex: hx, custom: true };
      } else {
        const s = db.prepare('SELECT id,name,code,hex FROM shades WHERE id=? AND active=1').get(Number(it.shadeId));
        if (!s) return bad(res, `Choose a colour for ${p.name}.`);
        shade = s;
      }
    }
    lines.push({ p, v, qty, shade });
  }
  // stock check and totals
  const need = new Map();
  for (const l of lines) { const k = l.p.id + '|' + l.v.label; need.set(k, (need.get(k) || 0) + l.qty); }
  for (const l of lines) if (need.get(l.p.id + '|' + l.v.label) > l.v.stock) return bad(res, `Only ${l.v.stock} left of ${l.p.name} (${l.v.label}).`);

  const items = lines.map(l => ({ productId: l.p.id, name: l.p.name, variant: l.v.label, price: money(l.v.price), qty: l.qty, shade: l.shade }));
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const sh = getSetting('shipping', { flat: 60, freeAbove: 500 });
  const shipping = subtotal >= sh.freeAbove ? 0 : sh.flat;
  const total = subtotal + shipping;
  const no = orderNo();

  let rzp = null;
  if (method === 'online') {
    try { rzp = await razorpay.orders.create({ amount: total * 100, currency: 'INR', receipt: no }); }
    catch (e) { console.error('Razorpay error', e?.error || e); return bad(res, 'Could not start online payment. Try cash on delivery.', 502); }
  }
  const tx = db.transaction(() => {
    for (const l of lines) {
      const p = db.prepare('SELECT variants FROM products WHERE id=?').get(l.p.id);
      const vs = JSON.parse(p.variants);
      const v = vs.find(x => x.label === l.v.label);
      if (v.stock < l.qty) throw new Error('STOCK');
      v.stock -= l.qty;
      db.prepare('UPDATE products SET variants=? WHERE id=?').run(JSON.stringify(vs), l.p.id);
    }
    db.prepare('INSERT INTO orders(order_no,customer,items,subtotal,shipping,total,payment_method,razorpay_order_id,user_id) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(no, JSON.stringify(customer), JSON.stringify(items), subtotal, shipping, total, method, rzp?.id || null, req.user.id);
  });
  try { tx(); } catch (e) { return bad(res, e.message === 'STOCK' ? 'Some items just sold out. Update your cart.' : 'Could not place the order.', 409); }
  res.status(201).json({ orderNo: no, total, paymentMethod: method, razorpay: rzp ? { orderId: rzp.id, amount: rzp.amount, keyId: KEY_ID } : null });
});

app.post('/api/payments/verify', orderLimiter, (req, res) => {
  if (!online) return bad(res, 'Online payment is not enabled.');
  const { orderNo: no, razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = req.body || {};
  const o = db.prepare('SELECT * FROM orders WHERE order_no=?').get(str(no, 40));
  if (!o || o.razorpay_order_id !== oid) return bad(res, 'Order not found.', 404);
  const expect = crypto.createHmac('sha256', KEY_SECRET).update(`${oid}|${pid}`).digest('hex');
  const a = Buffer.from(expect), b2 = Buffer.from(String(sig || ''));
  if (a.length !== b2.length || !crypto.timingSafeEqual(a, b2)) return bad(res, 'Payment could not be verified.', 400);
  db.prepare("UPDATE orders SET payment_status='paid', razorpay_payment_id=? WHERE id=?").run(String(pid), o.id);
  res.json({ ok: true });
});

app.get('/api/orders/track', orderLimiter, (req, res) => {
  const o = db.prepare('SELECT * FROM orders WHERE order_no=?').get(str(req.query.orderNo, 40));
  const phone = str(req.query.phone, 15).replace(/\D/g, '');
  if (!o) return bad(res, 'Order not found.', 404);
  const c = JSON.parse(o.customer);
  if (!phone || !c.phone.endsWith(phone.slice(-10))) return bad(res, 'Order not found.', 404);
  res.json({ orderNo: o.order_no, items: JSON.parse(o.items), subtotal: o.subtotal, shipping: o.shipping, total: o.total, paymentMethod: o.payment_method, paymentStatus: o.payment_status, status: o.status, createdAt: o.created_at });
});

// ---------- admin ----------
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
app.post('/api/admin/login', loginLimiter, (req, res) => {
  const email = str(req.body?.email, 120).toLowerCase();
  const a = db.prepare('SELECT * FROM admins WHERE email=?').get(email);
  if (!a || !bcrypt.compareSync(String(req.body?.password || ''), a.password_hash)) return bad(res, 'Wrong email or password.', 401);
  res.json({ token: jwt.sign({ id: a.id, email: a.email, role: 'admin' }, JWT_SECRET, { expiresIn: '12h' }) });
});
const auth = (req, res, next) => {
  const t = (req.headers.authorization || '').replace(/^Bearer /, '');
  try { const p = jwt.verify(t, JWT_SECRET); if (p.role !== 'admin') throw new Error('role'); req.admin = p; next(); } catch { bad(res, 'Please sign in again.', 401); }
};
const admin = express.Router();
admin.use(auth);

admin.get('/stats', (_req, res) => {
  const q = s => db.prepare(s).get();
  res.json({
    orders: q('SELECT COUNT(*) c FROM orders').c,
    newOrders: q("SELECT COUNT(*) c FROM orders WHERE status='new'").c,
    revenue: q("SELECT COALESCE(SUM(total),0) s FROM orders WHERE status!='cancelled' AND (payment_status='paid' OR payment_method='cod')").s,
    products: q('SELECT COUNT(*) c FROM products').c,
    lowStock: db.prepare('SELECT id,name,variants FROM products').all().flatMap(p => JSON.parse(p.variants).filter(v => v.stock <= 10).map(v => ({ id: p.id, name: p.name, variant: v.label, stock: v.stock })))
  });
});

admin.get('/products', (_req, res) => res.json(db.prepare('SELECT * FROM products ORDER BY id DESC').all().map(parseP)));
function cleanProduct(b) {
  const name = str(b.name, 120);
  if (name.length < 2) throw new Error('Enter a product name.');
  const variants = (Array.isArray(b.variants) ? b.variants : []).map(v => ({ label: str(v.label, 40), price: money(v.price), stock: Math.max(0, Math.floor(Number(v.stock) || 0)) }));
  if (!variants.length || variants.some(v => !v.label || !(v.price >= 0))) throw new Error('Add at least one size with a price.');
  const slug = str(b.slug || name, 120).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return { name, slug, category: str(b.category, 40) || 'other', type: b.type === 'paint' ? 'paint' : 'standard', description: str(b.description, 1500), image: str(b.image, 200), variants: JSON.stringify(variants), active: b.active === false ? 0 : 1 };
}
admin.post('/products', (req, res) => {
  try { const p = cleanProduct(req.body || {}); const r = db.prepare('INSERT INTO products(slug,name,category,type,description,image,variants,active) VALUES(@slug,@name,@category,@type,@description,@image,@variants,@active)').run(p); res.status(201).json({ id: r.lastInsertRowid }); }
  catch (e) { bad(res, String(e.message).includes('UNIQUE') ? 'A product with this name already exists.' : e.message); }
});
admin.put('/products/:id', (req, res) => {
  try { const p = cleanProduct(req.body || {}); const r = db.prepare('UPDATE products SET slug=@slug,name=@name,category=@category,type=@type,description=@description,image=@image,variants=@variants,active=@active WHERE id=@id').run({ ...p, id: Number(req.params.id) }); r.changes ? res.json({ ok: true }) : bad(res, 'Not found', 404); }
  catch (e) { bad(res, String(e.message).includes('UNIQUE') ? 'A product with this name already exists.' : e.message); }
});
admin.delete('/products/:id', (req, res) => { db.prepare('DELETE FROM products WHERE id=?').run(Number(req.params.id)); res.json({ ok: true }); });

const upload = multer({ storage: multer.diskStorage({ destination: uploads, filename: (_r, f, cb) => cb(null, crypto.randomBytes(8).toString('hex') + ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' })[f.mimetype]) }), limits: { fileSize: 3 * 1024 * 1024 }, fileFilter: (_r, f, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(f.mimetype)) });
admin.post('/upload', upload.single('image'), (req, res) => req.file ? res.json({ image: req.file.filename }) : bad(res, 'Upload a JPG, PNG or WebP image under 3 MB.'));

admin.get('/shades', (_req, res) => res.json(db.prepare('SELECT * FROM shades ORDER BY id').all().map(s => ({ ...s, active: !!s.active }))));
const cleanShade = b => { const hex = str(b.hex, 7); if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error('Enter a colour like #3d4a7a.'); const name = str(b.name, 60); if (!name) throw new Error('Enter a shade name.'); return { name, code: str(b.code, 20), hex: hex.toLowerCase(), active: b.active === false ? 0 : 1 }; };
admin.post('/shades', (req, res) => { try { const s = cleanShade(req.body || {}); const r = db.prepare('INSERT INTO shades(name,code,hex,active) VALUES(@name,@code,@hex,@active)').run(s); res.status(201).json({ id: r.lastInsertRowid }); } catch (e) { bad(res, e.message); } });
admin.put('/shades/:id', (req, res) => { try { const s = cleanShade(req.body || {}); db.prepare('UPDATE shades SET name=@name,code=@code,hex=@hex,active=@active WHERE id=@id').run({ ...s, id: Number(req.params.id) }); res.json({ ok: true }); } catch (e) { bad(res, e.message); } });
admin.delete('/shades/:id', (req, res) => { db.prepare('DELETE FROM shades WHERE id=?').run(Number(req.params.id)); res.json({ ok: true }); });

const STATUSES = ['new', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
admin.get('/orders', (_req, res) => res.json(db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 500').all().map(o => ({ ...o, customer: JSON.parse(o.customer), items: JSON.parse(o.items) }))));
admin.put('/orders/:id', (req, res) => {
  const o = db.prepare('SELECT * FROM orders WHERE id=?').get(Number(req.params.id));
  if (!o) return bad(res, 'Not found', 404);
  const status = STATUSES.includes(req.body?.status) ? req.body.status : o.status;
  const ps = ['pending', 'paid', 'failed'].includes(req.body?.paymentStatus) ? req.body.paymentStatus : o.payment_status;
  const note = req.body?.note !== undefined ? str(req.body.note, 500) : o.note;
  if (status === 'cancelled' && o.status !== 'cancelled') { // return stock
    for (const it of JSON.parse(o.items)) {
      const p = db.prepare('SELECT variants FROM products WHERE id=?').get(it.productId); if (!p) continue;
      const vs = JSON.parse(p.variants); const v = vs.find(x => x.label === it.variant); if (v) { v.stock += it.qty; db.prepare('UPDATE products SET variants=? WHERE id=?').run(JSON.stringify(vs), it.productId); }
    }
  }
  db.prepare('UPDATE orders SET status=?,payment_status=?,note=? WHERE id=?').run(status, ps, note, o.id);
  res.json({ ok: true });
});
admin.get('/settings', (_req, res) => res.json({ shipping: getSetting('shipping', { flat: 60, freeAbove: 500 }) }));
admin.put('/settings', (req, res) => { const s = req.body?.shipping || {}; setSetting('shipping', { flat: Math.max(0, money(s.flat) || 0), freeAbove: Math.max(0, money(s.freeAbove) || 0) }); res.json({ ok: true }); });
app.use('/api/admin', admin);

app.use('/api', (_req, res) => bad(res, 'Not found', 404));

// ---------- serve built client ----------
const dist = path.join(dir, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '1h', index: false, setHeaders: (res, p) => {
    if (p.endsWith('sw.js') || p.endsWith('offline.html')) res.setHeader('Cache-Control', 'no-cache');
    if (p.endsWith('.webmanifest')) res.setHeader('Content-Type', 'application/manifest+json');
    if (p.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } }));
  app.get('/{*splat}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.use((err, _req, res, _next) => { console.error(err); bad(res, err.code === 'LIMIT_FILE_SIZE' ? 'Image is over 3 MB.' : 'Something went wrong.', 500); });

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Shop API on http://localhost:${port}${online ? ' (Razorpay on)' : ' (cash on delivery only)'}`));
