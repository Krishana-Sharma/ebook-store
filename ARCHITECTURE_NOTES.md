# BookVerse — Architecture Notes

Study notes on how the project works. Everything here comes from reading the code in this repo; items marked *(not verified)* are inferences.

---

## 1. Big picture

```
 Browser (React app, :5173)
    │  axios → /api/...
    ▼
 Vite dev server (:5173)  ── proxy /api ──►  Express API (:4000, bound to 127.0.0.1)
                                                  │  Prisma ORM
                                                  ▼
                                            PostgreSQL (:5432)
```

Three tiers:

| Tier | Tech | Job |
|------|------|-----|
| Presentation | React 19 + TypeScript + Vite | UI, routing, calls the API |
| Application | Node.js + Express + TypeScript | Business rules, auth, validation |
| Data | PostgreSQL + Prisma | Stores users, books, orders, etc. |

It is an npm **workspaces monorepo**: the root `package.json` lists `frontend` and `server`. `npm run dev` at the root uses `concurrently` to start both.

---

## 2. Why each technology is used

| Tech | Why |
|------|-----|
| **React** | Component-based UI; state updates re-render only what changed |
| **TypeScript** | Types catch bugs at compile time; shared shapes (e.g. `AuthUser`) |
| **Vite** | Fast dev server and build; also provides the `/api` proxy |
| **React Router** | Client-side routing (`/catalog`, `/cart`, ...) without page reloads |
| **TanStack Query** | Fetching, caching and refetching server data (`staleTime: 30s`, `retry: 1`) |
| **React Hook Form + Zod** | Form state plus schema validation (login: valid email, non-empty password) |
| **Axios** | HTTP client with interceptors (attach token, handle 401) |
| **Express** | Minimal web framework: routes + middleware pipeline |
| **Prisma** | Type-safe ORM; schema file → migrations → generated client; parameterized queries (prevents SQL injection) |
| **PostgreSQL** | Relational DB — right fit for users/orders/payments with relationships and integrity |
| **JWT (jsonwebtoken)** | Stateless authentication |
| **bcryptjs** | Password hashing |
| **Zod (server)** | Validates request bodies before they reach business logic |
| **helmet / cors / express-rate-limit** | Security headers, origin restriction, brute-force protection |
| **morgan / compression** | Request logging, gzip responses |
| **Swagger UI + OpenAPI** | Interactive API docs at `/api/docs` |
| **Vitest + Supertest + Testing Library** | Unit, API and component tests |
| **Docker Compose** | One-command Postgres for development (needs WSL on Windows) |

---

## 3. Backend layering

Request flow inside `server/src`:

```
routes/  →  controllers/  →  services/  →  config/database.ts (Prisma)  →  PostgreSQL
```

- **routes** — map URL + method to a controller (`/api/auth`, `/api/books`, `/api/...catalog`).
- **controllers** — parse and validate input with Zod (`loginSchema`), call a service, send the response.
- **services** — business logic (`auth.service.ts`, `order.service.ts`, `cart.service.ts`, `payment.service.ts`, ...).
- **middleware** — `authenticate`, `optionalAuth`, `requireRole`, `errorHandler`, `notFound`.
- **utils** — `jwt.ts` (sign/verify tokens, order numbers, slugs), `response.ts` (uniform JSON shape).
- **config** — `index.ts` reads env vars; `database.ts` creates one shared `PrismaClient`.

Services throw plain objects like `{ code, message, status }`; the error-handler middleware turns them into JSON responses *(not verified in detail)*.

All responses use one envelope: `{ success: true, data: ... }` or `{ success: false, error: { code, message } }`.

### Startup (`index.ts`)
1. `config` loads `.env` via dotenv. Missing `DATABASE_URL` or `JWT_SECRET` throws immediately (fail fast).
2. `prisma.$connect()` — if the DB is unreachable, the server exits.
3. `app.listen(4000, '127.0.0.1')` — bound to localhost only, not `0.0.0.0`.

### Middleware order in `app.ts`
helmet → CORS (origin `http://localhost:5173`, credentials on) → global rate limit (200 / 15 min on `/api/`) → auth rate limit (20 / 15 min on `/api/auth/`) → morgan → compression → JSON body parser (10 MB) → cookie parser → docs → routes → `notFound` → `errorHandler`.

---

## 4. PostgreSQL and the database

**What Postgres is:** a relational database server. Data lives in tables with typed columns, primary keys, foreign keys, unique constraints and transactions.

**Why relational here:** an e-commerce app is full of relationships — user → orders → order items → books → authors/categories — and needs consistency (an order must reference a real user and real books).

**Connection:** `DATABASE_URL="postgresql://bookworm:<db-password>@localhost:5432/bookworm_db"` in `server/.env`
= `postgresql://<user>:<password>@<host>:<port>/<database>`.

**Postgres roles vs app users** (this is what tripped us up locally):
- Postgres has its *own* users (roles): `postgres` (admin) and `bookworm` (the app's DB user). They only exist inside the DB server.
- App users (`demo@bookverse.app`) are *rows* in the `User` table. They are unrelated to Postgres roles.
- `pg_hba.conf` controls how clients may authenticate to Postgres (`scram-sha-256` = password required, `trust` = no password — only ever temporary).

### Prisma workflow
| Command | What it does |
|---------|--------------|
| `db:generate` | Generates the typed `PrismaClient` from `schema.prisma` |
| `db:migrate` | Applies schema changes to the DB (creates tables) |
| `db:seed` | Runs `prisma/seed.ts` to insert demo data (books, users, coupons) |
| `db:reset` | Drops and recreates everything, then reseeds |
| `db:studio` | GUI to browse tables |

### Data model (`schema.prisma`, 22 models)
- **Identity:** `User`, `Role`, `UserRole` (many-to-many; roles USER / ADMIN / GUEST)
- **Catalog:** `Book`, `Author`, `Publisher`, `Imprint`, `Category`, `BookCategory`, `BookPrice` (per format: EPUB/PDF)
- **Shopping:** `Cart`, `CartItem`, `Wishlist`, `WishlistItem`, `Address`
- **Orders:** `Order`, `OrderItem`, `Payment`
- **Loyalty/discounts:** `GiftPointAccount`, `GiftPointTransaction`, `Coupon`, `CouponRedemption`
- **Content/delivery:** `EbookAsset`, `EbookAccess`, `DownloadHistory`
- **Social:** `Review`, `Recommendation`

---

## 5. Authentication — login, JWT, passwords

### 5.1 Passwords
- On register: `bcrypt.hash(password, 12)`. Only the **hash** is stored in `User.passwordHash`.
- bcrypt is deliberately slow and salted, so a leaked DB doesn't reveal passwords.
- On login: `bcrypt.compare(plain, hash)`. The original password can't be recovered from the hash.

### 5.2 Register flow (`auth.service.ts`)
1. Check email not already used → else `409 EMAIL_EXISTS`.
2. Hash password.
3. Look up the `USER` role; create the user with a `UserRole` link.
4. Create supporting rows: `Cart`, `Wishlist`, `GiftPointAccount` with 500 welcome points.
5. Build `authUser` and sign a JWT; return `{ user, token }`.

### 5.3 Login flow
```
LoginPage form (Zod: valid email + non-empty password)
  → AuthContext.login() → authApi.login() → POST /api/auth/login
      → authLimiter (max 20 per 15 min)
      → controller: Zod loginSchema.safeParse
      → AuthService.login:
           findUnique(email)  (exact match, case-sensitive)
           user missing        → 401 Invalid email or password
           status != ACTIVE    → 403 Account is suspended
           bcrypt.compare fail → 401 Invalid email or password
           signToken(authUser)
      ← { user, token }
  → frontend stores token + user in localStorage, updates React state, navigates
```
The same message is used for "no such user" and "wrong password" so attackers can't tell which emails exist.

### 5.4 What a JWT is
A JSON Web Token has three base64url parts: `header.payload.signature`.
- **Header:** algorithm (HS256 by default in `jsonwebtoken`).
- **Payload (claims):** here the `AuthUser` — `id`, `email`, `firstName`, `lastName`, `roles` — plus `iat` / `exp`.
- **Signature:** HMAC of header+payload using `JWT_SECRET`.

The payload is **encoded, not encrypted** — anyone can read it, so never put secrets in it. The signature only proves it wasn't modified. Whoever has `JWT_SECRET` can forge tokens, so it must be long, random and never committed.

**Why JWT:** the server stores no session. Each request carries the token; the server verifies the signature and expiry. This scales easily and suits an SPA + API. Trade-off: a token can't be revoked before it expires (7 days here, `JWT_EXPIRES_IN`) unless you add a denylist or short expiry + refresh tokens. `JWT_REFRESH_EXPIRES_IN` exists in config, but I didn't see refresh-token logic in the files I read.

### 5.5 Using the token on each request
- Frontend `client.ts` request interceptor reads `bookverse_token` from localStorage and sends `Authorization: Bearer <token>`.
- Server `authenticate` middleware: extracts the token → `jwt.verify` → sets `req.user` → `next()`. Missing → `401 UNAUTHORIZED`; bad/expired → `401 INVALID_TOKEN`.
- `optionalAuth` — attaches the user if a valid token is present, otherwise continues anonymously (useful for public pages with personalised extras).
- `requireRole('ADMIN')` — checks `req.user.roles`; no user → 401, wrong role → `403 FORBIDDEN`.
- Frontend response interceptor: on any 401 it clears the stored token and user.

### 5.6 Authorization (RBAC)
Roles: `USER`, `ADMIN`, `GUEST`. Role names are embedded in the token and enforced **on the server** by `requireRole`. The frontend `isAdmin` flag (`user.roles.includes('ADMIN')`) only decides what to *show*; never trust it for security.

### 5.7 Security notes / known weaknesses
- **localStorage token:** simple, but readable by any XSS. httpOnly + SameSite cookies are safer. (`cookieParser` and `withCredentials` are set up, but auth currently uses the Bearer header.)
- **Email case:** login/register use the email exactly as typed (no lowercasing/trimming) — `Demo@bookverse.app` fails.
- **Rate limit:** 20 auth requests / 15 min / IP protects against brute force but also locks out legitimate repeat attempts.
- **No MFA, no refresh/revocation** in the code I read.
- The `.env.example` JWT secret is a placeholder; use a strong random value outside dev.

---

## 6. Frontend architecture

```
main.tsx → App.tsx
   QueryClientProvider (TanStack Query cache)
     AuthProvider (user, token, login/register/logout via Context)
       ToastProvider
         BrowserRouter → Routes
```

- **Auth state:** `AuthContext` initialises from localStorage so a refresh keeps you logged in; `isAuthenticated = !!user && !!token`.
- **Layouts:** `RootLayout` (header etc.), `CatalogLayout` (sidebar), `ProtectedLayout` (wraps the protected routes: cart, checkout, orders, library, wishlist, profile, admin).
- **Pages** in `pages/` map 1:1 to routes. `api/index.ts` groups API calls (`authApi`, ...); `api/client.ts` is the shared axios instance with `baseURL: '/api'`.
- **Why the proxy:** the browser calls `/api/...` on port 5173; Vite forwards to `http://127.0.0.1:4000`. This avoids CORS issues in dev.
- **Server state vs client state:** TanStack Query owns data from the API; Context owns auth; component state owns forms.

---

## 7. Business flows

### Shopping & checkout
Browse (public) → add to cart (needs login) → checkout with optional address, payment method, gift points and coupon.

`OrderService.createOrder`:
1. Load cart; empty → `400 EMPTY_CART`.
2. **Gift points:** redeemable = min(requested, balance, 50 % of subtotal ÷ rate). 100 points = ₹10 (`POINTS_TO_INR_RATE=0.1`).
3. **Coupon:** active, within the valid date range, subtotal ≥ minimum; percentage (with max cap) or flat.
4. `total = max(0, subtotal − discount + tax)`; tax is 0 for digital goods.
5. Create the `Order` with `paymentStatus: INITIATED` and its items.

### Payment (mock)
A `PaymentGateway` interface with a `MockPaymentGateway` (default 95 % success via `MOCK_PAYMENT_SUCCESS_RATE`). A real provider can replace it without touching checkout logic. On success: grant `EbookAccess`, award points (1 per ₹1).

### Seed data
Users: admin and demo; categories, authors, publishers, books, reviews, coupons `WELCOME20`, `SAVE50`, `READER10`, a demo address, 2,500 points for the demo user.

---

## 8. Security design summary

| Concern | Control |
|---------|---------|
| Passwords | bcrypt, 12 rounds |
| Auth | JWT bearer, signed with env secret, 7-day expiry |
| Authorization | Server-side role checks |
| Injection | Prisma parameterized queries; Zod input validation |
| Headers | helmet |
| Cross-origin | CORS limited to `CORS_ORIGIN` |
| Abuse | Rate limiting (global + stricter on auth) |
| Network exposure | API listens on `127.0.0.1` only |
| Secrets | In `server/.env` (git-ignored); app refuses to start without required ones |
| Payments | No card data stored; mock gateway only |

---

## 9. Environment variables (`server/.env`)
`DATABASE_URL`, `PORT`, `NODE_ENV`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, `CORS_ORIGIN`, `GIFT_POINTS_PER_INR`, `POINTS_TO_INR_RATE`, `MAX_POINTS_REDEMPTION_PERCENT`, `DEFAULT_PAGE_SIZE`, `MAX_PAGE_SIZE`, `MOCK_PAYMENT_SUCCESS_RATE`.

## 10. Running locally (this machine)
1. Postgres running with user `bookworm` / DB `bookworm_db` (Docker needs WSL; here the local Postgres 16 service on 5432 is used).
2. `cd server` → `npm.cmd run db:generate`, `db:migrate`, `db:seed`.
3. `cd server` → `npm.cmd run dev` (API :4000); `cd frontend` → `npm.cmd run dev` (UI :5173). `npm.cmd` is needed because PowerShell blocks `npm.ps1`.

## 11. Key files to read, in order
1. `server/src/index.ts`, `app.ts` — startup and middleware
2. `server/src/utils/jwt.ts`, `middleware/auth.ts` — tokens and guards
3. `server/src/services/auth.service.ts`, `controllers/auth.controller.ts` — login/register
4. `server/prisma/schema.prisma` — data model
5. `server/src/services/order.service.ts`, `payment.service.ts` — checkout
6. `frontend/src/api/client.ts`, `features/auth/AuthContext.tsx` — client auth
7. `frontend/src/App.tsx`, `layouts/index.tsx` — routing and protection
