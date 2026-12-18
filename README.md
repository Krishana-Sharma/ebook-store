# 📚 BookVerse — Production-Quality Ebook Marketplace

A complete full-stack e-commerce platform for ebooks, built with React + TypeScript (frontend) and Node.js + Express + PostgreSQL (backend).

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 20+ |
| npm | 10+ |
| Docker + Docker Compose | Latest |

---

## 1. Clone & Setup

```bash
# Copy environment files
cp server/.env.example server/.env

# Install all dependencies (root workspace)
npm install
```

---

## 2. Start the Database

```bash
# Start PostgreSQL in Docker (runs on port 5432)
docker compose up -d

# Wait for health check to pass (~10 seconds)
docker compose ps
```

---

## 3. Initialize the Database

```bash
cd server

# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Seed with realistic data
npm run db:seed
```

### Seed Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@bookverse.app | Admin@123456 |
| **User** | demo@bookverse.app | User@123456 |

### Coupon Codes
| Code | Discount |
|------|----------|
| `WELCOME20` | 20% off (max ₹100) |
| `SAVE50` | ₹50 off (orders ≥ ₹300) |
| `READER10` | 10% off (max ₹50) |

The demo user starts with **2,500 gift points** (≈ ₹250 value).

---

## 4. Start the Application

Open **two terminals**:

**Terminal 1 — Backend API:**
```bash
cd server
npm run dev
```
API runs at: http://localhost:4000  
API Docs: http://localhost:4000/api/docs

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```
App runs at: http://localhost:5173

Or start both simultaneously from root:
```bash
npm run dev
```

---

## 🗺️ Application Routes

| Route | Description | Auth |
|-------|-------------|------|
| `/` | Landing page with recommendations | Public |
| `/catalog` | Full book catalog with filters | Public |
| `/catalog/category/:id` | Browse by category | Public |
| `/catalog/author/:id` | Browse by author | Public |
| `/book/:id` | Book details, reviews, related books | Public |
| `/search?q=...` | Full-text search | Public |
| `/cart` | Shopping cart | Protected |
| `/checkout` | Complete checkout flow | Protected |
| `/order/:id/confirmation` | Purchase confirmation | Protected |
| `/orders` | Order history | Protected |
| `/library` | Purchased ebook library | Protected |
| `/library/:bookId` | Read/download specific ebook | Protected |
| `/wishlist` | Saved books | Protected |
| `/profile` | User profile | Protected |
| `/profile/addresses` | Address management | Protected |
| `/profile/wallet` | Gift points & transactions | Protected |
| `/admin` | Admin dashboard | Admin only |
| `/login` | Sign in | Public |
| `/register` | Create account | Public |

---

## 🏗️ Architecture

```
bookverse-ebook-store/
├── frontend/               # React + TypeScript + Vite
│   └── src/
│       ├── api/            # Axios API client
│       ├── components/     # Reusable UI components
│       │   ├── ui/         # Buttons, badges, stars, etc.
│       │   └── layout/     # Header, Sidebar
│       ├── features/
│       │   └── auth/       # AuthContext
│       ├── hooks/          # Custom React hooks
│       ├── pages/          # Route-level components
│       ├── layouts/        # Layout wrappers
│       └── types/          # TypeScript interfaces
│
├── server/                 # Node.js + Express + TypeScript
│   ├── src/
│   │   ├── config/         # App config, Prisma client
│   │   ├── controllers/    # HTTP handler functions
│   │   ├── middleware/     # Auth, error handling
│   │   ├── routes/         # Express routers
│   │   ├── services/       # Business logic
│   │   ├── types/          # TypeScript types
│   │   └── utils/          # Response helpers, JWT
│   └── prisma/
│       ├── schema.prisma   # Full database schema
│       └── seed.ts         # Realistic test data
│
├── openapi/
│   └── openapi.yaml        # OpenAPI 3.1 specification
│
├── tests/
│   ├── unit/               # Unit tests
│   └── integration/        # API integration tests
│
└── docker-compose.yml      # PostgreSQL service
```

---

## 🛢️ Database Schema

Key entities:

- **User** — Auth, roles, profile
- **Book** — Full catalog with metadata
- **Author / Publisher / Imprint** — Catalog hierarchy
- **Category / BookCategory** — Tagging
- **BookPrice** — Per-format pricing (EPUB/PDF)
- **Cart / CartItem** — Shopping cart
- **Order / OrderItem** — Purchase records
- **Payment** — Abstracted payment with mock gateway
- **GiftPointAccount / GiftPointTransaction** — Loyalty points
- **EbookAccess / DownloadHistory** — Digital delivery
- **Wishlist / WishlistItem** — Saved books
- **Address** — Billing addresses
- **Review** — Verified purchase reviews
- **Coupon / CouponRedemption** — Discount system
- **Recommendation** — Personalized suggestions

---

## 🔐 Authentication

- JWT Bearer tokens
- Password hashing with bcrypt (12 rounds)
- Protected routes on both frontend and backend
- Role-based access (GUEST / USER / ADMIN)
- Token stored in localStorage (refreshed on login)

---

## 💳 Payment (Mock/Sandbox)

The payment flow is a complete abstraction:

1. **Initiate** → Creates a payment record
2. **Process** → Mock gateway simulates 95% success rate
3. **Confirm** → Grants ebook access, awards gift points

```
PaymentGateway (interface)
    └── MockPaymentGateway (implementation)
         └── Real gateway can replace this without changing checkout logic
```

No real payment credentials. No real charges. Safe for development.

---

## 🎁 Gift Points

- **Earn**: 1 point per ₹1 spent
- **Redeem**: 100 points = ₹10
- **Max redeem**: 50% of order value
- **Welcome bonus**: 500 points on registration
- Demo user starts with 2,500 points

---

## 🔍 Search & Filtering

Server-side search with:
- Full-text search (title, author, publisher, description, ISBN)
- Category, price range, rating filters
- Sort by: relevance, price, rating, newest, best-selling
- Pagination with configurable page size

---

## 📡 API Documentation

Interactive Swagger UI available at:
```
http://localhost:4000/api/docs
```

OpenAPI 3.1 spec at:
```
openapi/openapi.yaml
```

---

## 🧪 Testing

```bash
# Server tests
cd server
npm run test

# Frontend component tests
cd frontend  
npm run test

# Run all tests from root
npm run test
```

Test coverage includes:
- Unit: JWT utils, pagination, payment gateway
- Integration: Auth API (register, login, profile)
- Component: UI components (StarRating, Badge, PriceDisplay, EmptyState)

---

## 🌐 Environment Variables

### Server (`server/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | — | PostgreSQL connection string |
| `PORT` | 4000 | Server port |
| `JWT_SECRET` | — | JWT signing secret (min 32 chars) |
| `JWT_EXPIRES_IN` | 7d | Token expiry |
| `CORS_ORIGIN` | http://localhost:5173 | Allowed frontend origin |
| `GIFT_POINTS_PER_INR` | 1 | Points earned per rupee |
| `POINTS_TO_INR_RATE` | 0.1 | INR value per point |
| `MAX_POINTS_REDEMPTION_PERCENT` | 50 | Max % of order redeemable with points |
| `MOCK_PAYMENT_SUCCESS_RATE` | 0.95 | Payment success probability (0-1) |

---

## 🔒 Security

- Helmet.js for security headers
- CORS restricted to configured origin
- Rate limiting: 200 req/15min global, 20 req/15min auth
- Input validation with Zod schemas
- Passwords hashed with bcrypt (12 rounds)
- JWT with configurable expiry
- No raw card numbers or CVV stored
- SQL injection prevention via Prisma ORM (parameterized queries)
- No sensitive data in logs
- Server binds to localhost only (127.0.0.1)

---

## 📱 Responsive Design

- **Desktop**: Sidebar + main content grid layout
- **Tablet**: Collapsible sidebar, adapted grid
- **Mobile**: Bottom navigation, stacked layout, no horizontal scroll

---

## ♿ Accessibility

- Semantic HTML5 elements
- ARIA labels on interactive elements
- Keyboard navigation support
- Visible focus states
- Skip-to-content link
- Alt text on book covers
- Screen reader compatible status messages
- Color contrast ratios ≥ 4.5:1

---

## 🛠️ Useful Commands

```bash
# Reset database and reseed
cd server && npm run db:reset

# Open Prisma Studio (DB GUI)
cd server && npm run db:studio

# Type check frontend
cd frontend && npm run type-check

# Lint frontend
cd frontend && npm run lint

# Build for production
npm run build
```

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Vite |
| Routing | React Router v7 |
| Data Fetching | TanStack Query v5 |
| Forms | React Hook Form + Zod |
| HTTP Client | Axios |
| Styling | CSS Modules (custom design system) |
| Backend | Node.js, Express.js, TypeScript |
| ORM | Prisma 6 |
| Database | PostgreSQL 16 |
| Auth | JWT (jsonwebtoken) |
| Validation | Zod |
| Testing | Vitest + React Testing Library + Supertest |
| API Docs | OpenAPI 3.1 + Swagger UI |
| Container | Docker Compose |
