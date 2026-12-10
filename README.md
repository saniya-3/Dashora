# Dashora

Dashora is a responsive quick-commerce storefront with browser-local customer accounts, a persistent product and inventory API, and a store-admin dashboard. Checkout and delivery are demonstration-only; no payment gateway or real courier is connected.

## Technology

- React 18, Vite, JavaScript, and responsive CSS
- Express REST API and a local JSON-file data store
- React Router, Framer Motion, and Lucide React
- Browser localStorage for customer sessions and cart state
- Node's built-in test runner for API tests

## Run locally

```bash
npm install
npm run dev
```

`npm run dev` starts the API at `http://127.0.0.1:3001` and the Vite website at `http://localhost:5173`. Vite proxies `/api` requests to Express. On first run, the API seeds the catalogue into `server/data/store.json`; this local runtime file is git-ignored.

The admin dashboard is at `/admin`. The local development key is `local-demo-admin-key-change-before-deploy`. To use another key, copy `.env.example` to `.env` and set `DASHORA_ADMIN_KEY`. Production mode refuses to start without an admin key.

Run the API test suite and a production build:

```bash
npm run test:api
npm run build
```

## Features

- Browse 24 seeded grocery products, search by name/category, and filter product categories
- Persist products and inventory changes in the local API store
- REST endpoints to list, search, create, update, and remove products, and adjust stock
- Server-priced checkout orders, stock validation/decrement, and order persistence
- Admin catalogue, inventory, and order-status management at `/admin`
- Customer registration, sign-in, persistent local demo session, and editable profile
- Profile-prefilled checkout, persistent cart, and order confirmation
- Responsive storefront, checkout, profile, auth, and admin pages

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/products?q=&category=` | Public product search/filter |
| `GET` | `/api/products/:id` | Read one active product |
| `POST` | `/api/orders` | Place an order using server prices and inventory |
| `POST` | `/api/admin/session` | Validate admin key |
| `GET`, `POST` | `/api/admin/products` | Read catalogue / add product |
| `PUT`, `DELETE` | `/api/admin/products/:id` | Update / remove product |
| `PATCH` | `/api/admin/products/:id/inventory` | Set product stock |
| `GET` | `/api/admin/orders` | View customer orders |
| `PATCH` | `/api/admin/orders/:id/status` | Update order status |

Admin API requests use the `X-Admin-Key` header.

## Project structure

```text
server/
  app.js           REST routes and request validation
  store.js         Atomic JSON persistence and inventory/order operations
  index.js         API server entry point
  api.test.js      API integration tests
src/
  components/      Shared storefront components
  context/         Persistent cart and local demo auth state
  data/            Catalogue seed data and categories
  pages/           Storefront, auth, profile, checkout, confirmation, and admin
  services/        Browser API client and local demo auth
```

## Limitations and security notes

The JSON store is a convenient single-process local MVP store, not a production database. Use a managed database and a migration strategy before deploying or running multiple server instances. Configure a long, unique admin key through the environment and never commit `.env`. The published development key is intentionally public and must never be used in production. Replace the shared admin key with server-managed admin identities, role-based authorization, secure sessions, and audit logging before deployment.

Customer authentication remains local-demo-only: account records and sessions live in browser localStorage, and passwords are PBKDF2-SHA-256 hashed. It is not a production identity system and doesn't provide email verification, password recovery, or cross-device sign-in. Use sample details and never reuse a real password.

Orders are stored by the local API, but checkout takes no payment and does not arrange a real delivery. Product images and Google Fonts come from external providers and require internet access.

## Git branch strategy

The `backend` feature branch is based on `usersuth`, preserving the authentication feature in its history. Integrate `usersuth` into `main` before merging `backend` to keep the merge base current. Later features can use separate branches such as `feature/order-tracking`, `feature/payment-integration`, and `feature/recommendation-system`.
