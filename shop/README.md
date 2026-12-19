# Abhivrudhi Herbals shop

One project with a React storefront, an admin portal and a Node.js API.

- Shop: herbal products and natural paints. Paint products let the customer pick a colour and see a room preview.
- Cart, checkout, order tracking by order number and phone.
- Payments: cash on delivery works out of the box. UPI and cards turn on when you add Razorpay keys.
- Admin portal at `/admin`: dashboard, orders (status, payment, notes), products (photos, sizes, prices, stock), paint shades, shipping settings.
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
