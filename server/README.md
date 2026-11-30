# Storefront API

Backend for the Storefront e-commerce showcase. Built with **Node.js, Express 5 and MongoDB (Mongoose)**.

- **Accounts:** sign up, log in, stay signed in, log out. Passwords hashed with bcrypt; the session is a JWT in an httpOnly cookie.
- **Orders:** place an order, list your orders, view one. **Prices are calculated on the server**, never trusted from the browser.
- **AI shopping assistant:** Claude with tools that search the real catalogue and look up the shopper's orders. The API key stays on the server.

## Setup

Needs **Node.js 20.6 or newer** (`node -v`).

```bash
cd server
npm install
cp .env.example .env      # on Windows: copy .env.example .env
```

Fill in `.env`:

1. **`MONGODB_URI`:** create a free cluster on MongoDB Atlas, add a database user, allow your IP under *Network Access*, then copy the connection string (*Connect → Drivers*). Put `/storefront` before the `?` to name the database.
2. **`JWT_SECRET`:** any long random string. To generate one:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
3. **`ANTHROPIC_API_KEY`** (optional): turns on the real assistant. Get a key from console.anthropic.com. Without it, the frontend uses its scripted replies.

```bash
npm run dev     # restarts on every save
```

Open <http://localhost:4000/api/health>. You should see `{"ok":true}`.

Run the unit tests with `npm test`.

## Project structure

```
src/
  server.js            connects to MongoDB, then starts listening
  app.js               Express app: security headers, JSON, cookies, routes, errors
  config.js            reads .env and fails clearly if something is missing
  db.js                MongoDB connection
  models/              User, Order (Mongoose schemas)
  routes/              URL → middleware → controller
  controllers/         what each endpoint does
  middleware/          requireAuth / optionalAuth, validate, rate limits, error handler
  lib/
    schemas.js         request body rules (zod), matching the frontend forms
    catalog.js         loads products from DummyJSON, caches 30 min, same pricing as the frontend
    pricing.js         delivery fees, promo codes, totals
    authCookie.js      create / read / clear the login cookie
    orderCard.js       order → tracking card for the chat panel
    httpError.js       errors with a status code and a user-safe message
test/                  unit tests for pricing, catalogue mapping, search, order cards
```

## API reference

All replies are JSON. Errors always look like `{ "error": "message", "fields"?: { "email": "…" } }`.

### Auth: `/api/auth`

| Method & path | Body | Reply |
| --- | --- | --- |
| `POST /signup` | `{ name, email, phone?, password }` | `201 { user }` + login cookie · `409` email taken |
| `POST /login` | `{ email, password, remember? }` | `200 { user }` + login cookie · `401` wrong details |
| `GET /me` | none | `200 { user }`, or `{ user: null }` when signed out |
| `POST /logout` | none | `204`, cookie cleared |

Limited to 20 requests per 15 minutes per IP.

### Orders: `/api/orders` (signed in only)

| Method & path | Body | Reply |
| --- | --- | --- |
| `POST /` | `{ items: [{ productId, variant?, qty }], shipping, payment, promoCode?, contact: { email, phone }, address: { name, line1, city, state, pin } }` | `201 { order }` |
| `GET /` | none | `{ orders }`, newest first |
| `GET /:id` | none | `{ order }` · `404` if it isn't yours |

`shipping` is `standard` or `express`; `payment` is `upi`, `card`, `net` or `cod`.

### Assistant: `/api/assistant`

| Method & path | Body | Reply |
| --- | --- | --- |
| `POST /` | `{ messages: [{ role: 'user' \| 'assistant', text }] }` (last one from the user) | `{ text, productIds?, list?, compare?, order?, chips? }` · `503` if no API key |

Works signed out; when signed in it can also look up the shopper's orders. Limited to 30 messages per 10 minutes per IP.

## Security decisions

| Decision | Why |
| --- | --- |
| bcrypt (12 rounds) | stored passwords can't be reversed, and each guess is slow |
| Token in an **httpOnly, sameSite=lax** cookie | page JavaScript can't read it (XSS), and cross-site posts don't send it (CSRF) |
| Same error for "no such email" and "wrong password", with a dummy hash compare | doesn't reveal which emails are registered, by message or by timing |
| Server-side prices from the catalogue | a shopper can't edit the browser request to pay less |
| Orders filtered by owner | nobody can open someone else's order by guessing its id |
| zod validation on every body | bad or malicious input is rejected before it reaches the database |
| Rate limits on auth and the assistant | slows password guessing and caps AI costs |
| helmet security headers, a 100 kb body limit, generic 500 messages | standard hardening; internal errors aren't leaked |
| No card numbers stored or accepted | that's a payment gateway's job (e.g. Razorpay); storing them needs PCI compliance |

## Keep in sync with the frontend

`CATEGORY_MAP` and `mapProduct()` in `src/lib/catalog.js` must match `src/data/products.js` in the React app, and the rules in `src/lib/pricing.js` must match `CartContext`. Otherwise shoppers would see one price and be charged another.

## Deploying (later)

Build the React app (`npm run build` in `client/`), then set `CLIENT_DIST=../client/dist` and `NODE_ENV=production`. This server will then serve the website and the API from one address, so the login cookie keeps working without CORS. Hosts like Render or Railway can run it with `npm start` and your `.env` values as environment variables.
