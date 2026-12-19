import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { db } from './db.js';

const PROD = process.env.NODE_ENV === 'production';
export const SECRET = process.env.JWT_SECRET || (PROD ? null : 'dev-secret-change-me');
const PROVIDER = (process.env.SMS_PROVIDER || '').toLowerCase(); // 'msg91' or empty (development: OTP is returned in the response)
const OTP_TTL_MS = 5 * 60 * 1000;
const hashOtp = (phone, code) => crypto.createHmac('sha256', SECRET).update(`${phone}:${code}`).digest('hex');
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const cleanPhone = v => { const d = String(v || '').replace(/\D/g, ''); const t = d.slice(-10); return d.length >= 10 && /^[6-9]\d{9}$/.test(t) ? t : null; };

async function sendSms(phone, code) {
  if (PROVIDER === 'msg91') {
    // MSG91 OTP API. Needs MSG91_AUTHKEY and an approved MSG91_TEMPLATE_ID (DLT registration is required in India).
    const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(process.env.MSG91_TEMPLATE_ID)}&mobile=91${phone}&authkey=${encodeURIComponent(process.env.MSG91_AUTHKEY)}&otp=${code}`;
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.type === 'error') throw new Error('SMS provider error: ' + (j.message || r.status));
    return { sent: true };
  }
  if (PROD) throw new Error('SMS is not configured. Set SMS_PROVIDER and its keys.');
  console.log(`[dev] OTP for ${phone}: ${code}`);
  return { sent: false, devOtp: code };
}

const ipLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false });

export function mount(app) {
  app.post('/api/auth/request-otp', ipLimiter, async (req, res) => {
    const phone = cleanPhone(req.body?.phone);
    if (!phone) return bad(res, 'Enter a valid 10-digit mobile number.');
    const now = Date.now();
    const recent = db.prepare('SELECT COUNT(*) c FROM otps WHERE phone=? AND created_at>?').get(phone, now - 10 * 60 * 1000).c;
    if (recent >= 3) return bad(res, 'Too many codes requested. Try again in 10 minutes.', 429);
    const last = db.prepare('SELECT created_at FROM otps WHERE phone=? ORDER BY id DESC LIMIT 1').get(phone);
    if (last && now - last.created_at < 30 * 1000) return bad(res, 'Wait 30 seconds before asking for a new code.', 429);
    const code = String(crypto.randomInt(100000, 1000000));
    try {
      const r = await sendSms(phone, code);
      db.prepare('INSERT INTO otps(phone,code_hash,expires_at,created_at) VALUES(?,?,?,?)').run(phone, hashOtp(phone, code), now + OTP_TTL_MS, now);
      res.json({ ok: true, ...(r.devOtp ? { devOtp: r.devOtp } : {}) });
    } catch (e) { console.error(e.message); bad(res, 'Could not send the code. Try again.', 502); }
  });

  app.post('/api/auth/verify-otp', ipLimiter, (req, res) => {
    const phone = cleanPhone(req.body?.phone); const code = String(req.body?.code || '').trim();
    if (!phone || !/^\d{6}$/.test(code)) return bad(res, 'Enter the 6-digit code.');
    const row = db.prepare('SELECT * FROM otps WHERE phone=? AND used=0 ORDER BY id DESC LIMIT 1').get(phone);
    if (!row || row.expires_at < Date.now()) return bad(res, 'This code has expired. Ask for a new one.');
    if (row.attempts >= 5) return bad(res, 'Too many wrong attempts. Ask for a new code.', 429);
    db.prepare('UPDATE otps SET attempts=attempts+1 WHERE id=?').run(row.id);
    const a = Buffer.from(hashOtp(phone, code)), b = Buffer.from(row.code_hash);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return bad(res, 'Wrong code. Check and try again.');
    db.prepare('UPDATE otps SET used=1 WHERE phone=?').run(phone);
    let u = db.prepare('SELECT * FROM users WHERE phone=?').get(phone); let isNew = false;
    if (!u) { const r = db.prepare('INSERT INTO users(phone) VALUES(?)').run(phone); u = db.prepare('SELECT * FROM users WHERE id=?').get(r.lastInsertRowid); isNew = true; }
    res.json({ token: jwt.sign({ uid: u.id, role: 'user' }, SECRET, { expiresIn: '30d' }), user: pub(u), isNew });
  });

  app.get('/api/me', requireUser, (req, res) => res.json(pub(req.user)));
  app.put('/api/me', requireUser, (req, res) => {
    const s = (v, n) => String(v ?? '').trim().slice(0, n);
    const b = req.body || {};
    const email = s(b.email, 120);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad(res, 'Enter a valid email or leave it empty.');
    const pin = s(b.pincode, 6);
    if (pin && !/^\d{6}$/.test(pin)) return bad(res, 'Enter a 6-digit pincode.');
    db.prepare('UPDATE users SET name=?,email=?,address=?,city=?,state=?,pincode=? WHERE id=?').run(s(b.name, 80), email, s(b.address, 300), s(b.city, 80), s(b.state, 80), pin, req.user.id);
    res.json(pub(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)));
  });
  app.get('/api/me/orders', requireUser, (req, res) => {
    const rows = db.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 200').all(req.user.id);
    res.json(rows.map(o => ({ orderNo: o.order_no, items: JSON.parse(o.items), subtotal: o.subtotal, shipping: o.shipping, total: o.total, paymentMethod: o.payment_method, paymentStatus: o.payment_status, status: o.status, createdAt: o.created_at, customer: JSON.parse(o.customer) })));
  });
}
const pub = u => ({ id: u.id, phone: u.phone, name: u.name, email: u.email, address: u.address, city: u.city, state: u.state, pincode: u.pincode });

export function requireUser(req, res, next) {
  const t = (req.headers.authorization || '').replace(/^Bearer /, '');
  try {
    const p = jwt.verify(t, SECRET);
    if (p.role !== 'user') throw new Error('role');
    const u = db.prepare('SELECT * FROM users WHERE id=?').get(p.uid);
    if (!u) throw new Error('nouser');
    req.user = u; next();
  } catch { bad(res, 'Please sign in to continue.', 401); }
}
