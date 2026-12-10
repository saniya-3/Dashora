# Dashora

Dashora is a responsive quick-commerce storefront MVP for browsing everyday groceries and placing a simulated 10-minute delivery order. It uses an original visual identity and demo-only checkout; no payment, account, API, or delivery service is connected.

## Technology

- React 18 and Vite
- JavaScript, CSS, and responsive layouts
- React Router for the shop, checkout, and confirmation pages
- Framer Motion for restrained entrance animations
- Lucide React icons
- Browser localStorage for cart persistence

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with `npm run build`.

## Features

- Product browsing across eight categories, instant search, and empty search state
- 24 local mock products with Indian Rupee prices and real Unsplash product photography
- Add, increment, decrement, and remove cart items; cart persists across reloads
- Checkout form validation, free delivery over ₹299, and simulated order confirmation
- Local demo account registration and sign-in, persistent session, and editable profile
- Responsive home, checkout, and order confirmation pages

## Project structure

```text
src/
  components/   Shared header, footer, product card, and brand mark
  context/      Persistent cart and local demo auth state
  data/         Local categories and products
  pages/        Home, auth, profile, checkout, and order confirmation
  services/     Browser-local account and session operations
  App.jsx       Application routes
  main.jsx      React entry point
  styles.css    Global and responsive styles
```

## MVP limitations

Products and prices are sample data. Images and Google Fonts are served by external providers and require internet access. Checkout is a local demonstration only: it does not collect payment or create a real delivery. Location selection is presentational and does not provide address lookup.

Authentication on the `usersuth` branch is for local demonstration only. Account records and sessions live in this browser's localStorage; passwords are PBKDF2-SHA-256 hashed, not stored as plaintext. This is not a production authentication system: local browser data is not protected from someone with access to the device or browser, and there is no server-side identity verification, email confirmation, password reset, or cross-device sign-in. Use sample details and never reuse a real password.

## Roadmap ideas

Backend-managed authentication, account recovery, email verification, backend product and order APIs, admin/inventory tools, delivery tracking, payments, recommendations, and delivery-partner workflows are intentionally out of scope for this demo.

## Suggested branch strategy

Build each future capability independently from the MVP baseline, for example `feature/user-authentication`, `feature/backend-api`, `feature/admin-dashboard`, `feature/order-tracking`, `feature/payment-integration`, `feature/recommendation-system`, and `feature/delivery-management`.
