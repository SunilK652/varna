# Abhivrudhi Herbals shop

One project with a React storefront, an admin portal and a Node.js API.

- Shop: herbal products and natural paints. Paint products let the customer pick a colour and see a room preview.
- Guests can browse and fill the cart. At checkout the customer signs in with their mobile number and a 6-digit OTP. No password. Signed-in customers get an account page with their orders and profile, and a saved delivery address.
- Order tracking by order number and phone still works.
- Payments: cash on delivery works out of the box. UPI and cards turn on when you add Razorpay keys.
- Admin portal at `/admin`: dashboard, orders (status, payment, notes), products (photos, sizes, prices, stock), paint shades, shipping settings.
- Mobile-first: phone bottom menu, sticky Add to cart and Place order bars, 44 px touch targets, 16 px inputs (no iOS zoom), tablet layouts, and card-style lists in the admin portal on phones.
- Installable app (PWA): customers can add the shop to their phone's home screen. Android shows an Install button; iPhone shows a hint to use Share, then Add to Home Screen. The service worker caches only static files and photos, never orders or API data. Replace the icons in `client/public/icons/` with the client's logo (192, 512, maskable 512 and a 180 apple-touch icon). After changing the service worker, bump `VERSION` in `client/public/sw.js`.
- Stack: React 18 + Vite, Express, SQLite (better-sqlite3).

## Run it on your computer

```
cd ahpl-shop
npm run install:all
cp server/.env.example server/.env      # then edit the values
npm run dev:server                      # API on http://localhost:4000
npm run dev:client                      # shop on http://localhost:5173
```

Admin: http://localhost:5173/admin/login. Default login is `admin@example.com` / `admin123` until you set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env` before the first start. The admin account is created once, on first start. To change the password later, delete the row in the `admins` table or the `shop.db` file (this also deletes orders), or ask a developer to add a change-password page.

## Deploy (one server serves both shop and API)

Build command: `npm run build`   Start command: `npm start`   Node 20 or newer.

Set these environment variables on the host:

| Variable | Value |
|---|---|
| NODE_ENV | production |
| JWT_SECRET | a long random string |
| ADMIN_EMAIL, ADMIN_PASSWORD | your admin login (the server refuses to start in production with the default password) |
| RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET | optional, turns on UPI and cards |
| DB_FILE | optional path for the database file, for example `/data/shop.db` |

Important: the database (`shop.db`) and uploaded photos (`server/uploads`) live on disk. Use a host with a persistent disk or volume (Render disk, Railway volume, a VPS) and keep both on it. On hosts with a temporary disk you will lose orders when it restarts. Back up `shop.db` regularly.

## Customer login by mobile OTP

While developing, leave `SMS_PROVIDER` empty: the OTP is shown on the login screen so you can test. In production the server refuses to run without a real SMS provider.

To send real SMS, use MSG91 (built in):

1. Create an MSG91 account and complete DLT registration (required for SMS in India). Create and get approval for an OTP template.
2. Set `SMS_PROVIDER=msg91`, `MSG91_AUTHKEY` and `MSG91_TEMPLATE_ID` on the host.
3. Test with a real number. Check MSG91's current API docs, because the request format can change.

Another provider (Twilio, Fast2SMS and so on) can be added in `server/auth.js`, function `sendSms`.

Safeguards in place: codes expire in 5 minutes, are stored hashed, allow 5 wrong tries, allow 3 requests per phone per 10 minutes and one per 30 seconds, and are rate-limited per IP.

## Online payments (Razorpay)

1. Create a Razorpay account and get test keys.
2. Put the keys in the environment variables above and restart.
3. Checkout now shows "UPI, cards and net banking". Payments are confirmed on the server by checking Razorpay's signature.
4. Switch to live keys after Razorpay approves the account.

## Before launch

- Replace sample paint products, prices and descriptions in the admin portal.
- Check MRP and stock for every product. "No 2 Sugar" and "True Stevia" have placeholder prices.
- Keep product descriptions to claims that are allowed on the approved labels.
- Add privacy policy, terms and refund pages. Add GST invoice details if required.
- Order emails, SMS or WhatsApp alerts are not included yet. New orders appear in the admin dashboard.
