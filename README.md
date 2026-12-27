# Fam2Home

**Fresh from Farmers, Direct to Your Home.**

A portable full-stack web platform connecting farmers directly with households, featuring a Customer Storefront, Farmer Portal, Admin Panel, Delivery Partner View, live Google Maps routes, and server-verified authentication across every role.

## Project Structure

```text
farmtohome/
├── server.ts                       # HTTP server entrypoint (Vite middleware in dev, dist/ in prod)
├── server/
│   ├── app.ts                      # Express app factory wiring middleware & API routers
│   ├── config/
│   │   └── env.ts                  # Typed environment configuration loader
│   ├── middleware/
│   │   ├── auth.ts                 # Bearer token extraction & auth guard middleware
│   │   └── security.ts             # Baseline HTTP security headers
│   ├── routes/
│   │   ├── authRoutes.ts           # /api/auth/* routes
│   │   ├── healthRoutes.ts         # /api/health route
│   │   └── suggestionsRoutes.ts    # /api/suggestions route
│   ├── services/
│   │   ├── authService.ts          # Password hashing (scrypt), sessions & role isolation
│   │   └── suggestionsService.ts   # Healthy eating recommendations integration
│   └── utils/
│       └── crypto.ts               # Hashing, timing-safe comparison & HMAC token helpers
├── src/
│   ├── App.tsx                     # Root router, auth gate & shared application state
│   ├── main.tsx                    # React entrypoint & Google Maps quota event listener
│   ├── index.css                   # Tailwind CSS v4 styles & theme variables
│   ├── types.ts                    # Shared TypeScript domain interfaces
│   ├── data/
│   │   └── seed.ts                 # Seed catalog, farmers, orders, translations & regions
│   ├── services/
│   │   └── api.ts                  # Typed frontend REST API client
│   ├── tokens/
│   │   └── designTokens.ts         # Brand palette & typography tokens
│   ├── utils/
│   │   ├── commerce.ts             # Pricing, cart summary, filters & CSV parser logic
│   │   └── commerce.test.ts        # Unit tests (node:test)
│   ├── assets/images/              # Bundled farm & produce photography
│   └── components/
│       ├── auth/                   # MainLoginScreen, AuthGate, PanelSessionBar
│       ├── layout/                 # Header, Footer, Toast, StateViews
│       ├── maps/                   # Google Maps provider, farm pins & live route map
│       ├── storefront/             # Home, Shop, Product Detail, Farmer Profile, Cart, Checkout, Tracking, Account
│       └── portals/                # Farmer Portal, Admin Panel, Delivery Partner View, Design System
├── public/assets/farmtohome/       # Brand logo & static public assets
├── Dockerfile                      # Multi-stage production container build
├── .dockerignore
├── .env.example                    # Environment variable template
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your keys:
   - `GEMINI_API_KEY` — Enables AI healthy-eating recommendations (`/api/suggestions`).
   - `VITE_GOOGLE_MAPS_API_KEY` — Enables live Google Maps farm pins & delivery routes.
   - `ADMIN_PASSCODE` — Optional server-side passcode for the Admin panel (if unset, the first-run setup form in the Admin tab lets you claim the admin account once).
   - `SESSION_SECRET` — Optional HMAC secret for signing session tokens (defaults to a random CSPRNG secret per boot).
   - `PORT` — Server port (defaults to `3000`).

3. **Run in development**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite full-stack dev server on port `3000`. |
| `npm run build` | Builds the production React bundle into `dist/`. |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`). |
| `npx tsx --test src/utils/commerce.test.ts` | Runs pure commerce logic unit tests. |

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check. |
| `GET` | `/api/auth/status` | Public auth configuration flags (`adminConfigured`, `envAdminActive`). |
| `POST` | `/api/auth/register` | Create a `customer`, `farmer`, or `delivery` account (blocks `admin` self-registration). |
| `POST` | `/api/auth/claim-admin` | One-time Admin setup when `ADMIN_PASSCODE` is unset and no admin exists. |
| `POST` | `/api/auth/login` | Sign in to any panel and receive an opaque Bearer session token. |
| `GET` | `/api/auth/me` | Verify the current Bearer session and return the authenticated user. |
| `POST` | `/api/auth/logout` | Immediately revoke the current Bearer session. |
| `POST` | `/api/suggestions` | Returns healthy eating suggestions grounded in the current produce catalog. |

## Deployment with Docker

```bash
docker build -t farmtohome .
docker run -p 3000:3000 --env-file .env farmtohome
```

## Fam2Home Database (PostgreSQL)

Accounts, sessions, payments, products, orders, and shared marketplace state are persisted in PostgreSQL via Drizzle ORM (`src/db/schema.ts`):

- `users` & `sessions` — Customer, Farmer, Delivery, and Admin accounts (supports email/password and Google Sign-In).
- `products` & `orders` — Normalized farm produce catalog and customer order records.
- `payment_intents` — PhonePe, Paytm, Google Pay, and UPI QR payment sessions and verification records.
- `app_state` — Shared marketplace settings, farmers, reviews, banners, tickets, and delivery tasks.

To use your own PostgreSQL instance name when deploying outside this platform (for example, `farmtohome-db`), create a new PostgreSQL database in Google Cloud, Supabase, Neon, or Railway and point `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, and `SQL_DB_NAME` to it.
