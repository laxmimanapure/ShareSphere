# ShareSphere

**ShareSphere** is a community resource-sharing web application for college students and local residents. Members can list idle items (electronics, tools, books, kitchenware, sports & event gear), request conflict-free borrow dates, track returns, and build a transparent Trust Score.

## Features
- **Resource Marketplace (`/explore`)**: Search, category filter, availability status (`AVAILABLE`, `ON_LOAN`, `BOOKED`), and sorting by newest, value, or owner Trust Score.
- **Smart Need Matcher & Listing Assistant**: AI-powered item matching and listing auto-fill via `@google/genai` with automatic Basic-mode fallback if `GEMINI_API_KEY` is unset or times out.
- **Conflict-Safe Borrow Requests (`/resources/:id`)**: Transactional overlap detection against active loans and duplicate pending requests from the same borrower.
- **Role-Based Dashboard (`/dashboard`)**: Separate **Borrowing** (My Requests) and **Lending** (Incoming Requests) views, plus a **Needs your attention** panel scoped strictly per request role (`ownerId` vs `borrowerId`), with window-focus refetch and cross-tab auth sync.
- **Two-Party Handover & Ratings**: Status lifecycle (`PENDING` → `APPROVED` → `RETURN_PENDING` → `RETURNED`) with activity timeline (`RequestEvent`) and mutual 1–5 star ratings (`Rating`) feeding into each user's 0–100 Trust Score.
- **Community Impact (`/impact`) & Profiles (`/profile/:id`)**: Live community stats, category/monthly charts, top lenders leaderboard, and Trust Score breakdowns.

## Tech Stack
- **Client**: React 19, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), `react-router` v7, `motion`, `recharts`, `lucide-react`
- **Server**: Node.js 24, Express 5, MongoDB Atlas with Mongoose 8, `zod`, `jsonwebtoken`, `bcryptjs`, `@google/genai`
- **Testing**: Built-in Node test runner (`node --test`) against the isolated `sharesphere_test` database

## Architecture

```mermaid
flowchart LR
  Browser["React SPA (Vite :5173)"] -->|"REST /api/* + Bearer JWT"| API["Express 5 API (:4000)"]
  API -->|"Mongoose ODM"| Atlas[("MongoDB Atlas (sharesphere)")]
  API -->|"Optional AI Match / Assist"| Gemini["Google Gemini API"]
```

## Folder Structure

```text
sharesphere/
├── client/                  # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── src/
│   │   ├── api/             # Fetch wrapper & token storage (client.js)
│   │   ├── components/      # Layout, modals, badges, cards, skeletons
│   │   ├── context/         # AuthContext (with cross-tab sync) & ToastContext
│   │   ├── pages/           # Landing, Explore, ResourceDetail, Dashboard, Profile, Impact
│   │   └── utils/           # Category metadata & currency formatting
│   └── package.json
├── server/                  # Express 5 + Mongoose backend
│   ├── src/
│   │   ├── config/          # env.js (.env loader) & db.js (Atlas connection + indexes)
│   │   ├── middleware/      # auth.js (JWT sign/verify) & errorHandler.js
│   │   ├── models/          # User, Resource, BorrowRequest, RequestEvent, Rating
│   │   ├── routes/          # auth, users, resources, requests, stats, ai
│   │   ├── seed/            # seed.js (reset+seed) & migrateRequestOwners.js
│   │   ├── services/        # aiService.js (Gemini + fallback)
│   │   └── utils/           # availability, dates, errors, trustScore
│   └── test/
│       └── api.test.js      # Integration tests (sharesphere_test DB)
├── .env.example
└── package.json             # Root workspace scripts
```

## Database Collections & Relationships

| Collection | Key Fields | Relationships |
| --- | --- | --- |
| `users` | `name`, `email` (unique), `passwordHash`, `community`, `location`, `bio` | Referenced as `ownerId`, `borrowerId`, `actorId`, `raterId`, `rateeId` |
| `resources` | `ownerId`, `title`, `category`, `condition`, `estimatedValue`, `maxDays`, `pickupLocation`, `state` (`ACTIVE` \| `PAUSED` \| `DELETED`), `bookingVersion` | `ownerId` → `users._id` |
| `borrowrequests` | `resourceId`, `ownerId`, `borrowerId`, `startDate`, `dueDate`, `status`, `decisionNote`, `decidedAt`, `returnMarkedAt`, `returnedAt` | `resourceId` → `resources._id`; `ownerId` → `users._id` (from item); `borrowerId` → `users._id` (from JWT) |
| `requestevents` | `requestId`, `actorId`, `status`, `note` | `requestId` → `borrowrequests._id`; `actorId` → `users._id` |
| `ratings` | `requestId`, `raterId`, `rateeId`, `score` (1–5), `comment` | Unique on `(requestId, raterId)` |

## API Endpoints & Access Control

| Method & Path | Who May Call | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | API health check |
| `POST /api/auth/register` | Public | Create user account & return JWT |
| `POST /api/auth/login` | Public | Authenticate & return JWT |
| `GET /api/auth/me` | Authenticated | Return current user profile + trust score |
| `GET /api/users/:id` | Public (optional auth) | Public profile, trust score, listings, ratings |
| `GET /api/resources` | Public | List/search/filter active items |
| `GET /api/resources/mine` | Authenticated | List current user's non-deleted items |
| `GET /api/resources/:id` | Public (optional auth) | Item details, booked dates, and caller's active request |
| `POST /api/resources` | Authenticated | Create listing (`ownerId` set from JWT) |
| `PATCH /api/resources/:id` | Item Owner only (`403` otherwise) | Edit listing or pause/resume |
| `DELETE /api/resources/:id` | Item Owner only (`403` otherwise; `409` if active loan) | Soft-delete listing & reject pending requests |
| `POST /api/requests` | Authenticated (not item owner) | Create borrow request (`borrowerId` from JWT, `ownerId` from item) |
| `GET /api/requests` | Authenticated | List requests where user is `borrowerId` or `ownerId` |
| `GET /api/requests/:id` | Request `ownerId` or `borrowerId` (`403` otherwise) | Request detail, timeline events, ratings |
| `PATCH /api/requests/:id/approve` | Item Owner only (`403` otherwise; `409` if not `PENDING` or overlap) | Atomically approve request & auto-reject overlapping pending requests |
| `PATCH /api/requests/:id/reject` | Item Owner only (`403` otherwise; `409` if not `PENDING`) | Atomically decline pending request |
| `PATCH /api/requests/:id/cancel` | Request Borrower only (`403` otherwise) | Cancel `PENDING` (or `APPROVED` before `startDate`) request |
| `PATCH /api/requests/:id/mark-returned` | Request Borrower only (`403` otherwise) | Mark `APPROVED` loan as `RETURN_PENDING` |
| `PATCH /api/requests/:id/confirm-return` | Item Owner only (`403` otherwise) | Confirm return (`RETURNED`) |
| `POST /api/requests/:id/rating` | Request Owner or Borrower after `RETURNED` (`409` if already rated) | Submit 1–5 rating |
| `GET /api/dashboard` | Authenticated | Role-separated `borrowing`, `lending`, `needsAction`, and `counts` |
| `GET /api/public-stats` | Public | Summary counts for landing page |
| `GET /api/impact` | Public | Category breakdown, 6-month trend, top lenders |
| `POST /api/ai/match` | Public | Smart Need Matcher |
| `POST /api/ai/listing-assist` | Authenticated | Listing auto-fill assistant |

## Borrow Flow & Dashboard Rules

```mermaid
stateDiagram-v2
  [*] --> PENDING: Borrower submits request
  PENDING --> APPROVED: Owner approves (atomic)
  PENDING --> REJECTED: Owner declines / overlap auto-reject
  PENDING --> CANCELLED: Borrower cancels
  APPROVED --> CANCELLED: Borrower cancels before startDate
  APPROVED --> RETURN_PENDING: Borrower marks returned
  RETURN_PENDING --> RETURNED: Owner confirms return
  APPROVED --> RETURNED: Owner confirms return directly
```

- **Role is decided per request, not per account**: A user can be `ownerId` on one request and `borrowerId` on another.
- **Incoming / Needs Attention (`lending`)**: Only requests where `ownerId === currentUser` (Approve/Decline shown only when `status === 'PENDING'`; Confirm Return when `status === 'RETURN_PENDING'`).
- **My Requests (`borrowing`)**: Only requests where `borrowerId === currentUser`, showing status and borrower actions (Cancel / Mark Returned / Overdue alert / Rate), never Approve/Decline.
- **Server-Side Enforcement**: `401` if unauthenticated, `403` if wrong user, `409` if already decided or overlapping dates.

## Setup & Commands

### Prerequisites
- Node.js 20+ (tested on Node.js 24) and npm
- A MongoDB Atlas cluster (or local MongoDB replica set, required for transactions)

### Environment Variables (`.env`)
Copy `.env.example` to `.env` in the repository root and set:
- `PORT` — API server port (default `4000`)
- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — Secret used to sign and verify JWTs
- `GEMINI_API_KEY` — Optional Google Gemini API key (falls back to Basic mode if empty)
- `GEMINI_MODEL` — Gemini model name (default `gemini-2.5-flash`)

### MongoDB Atlas Setup
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user with read/write access and whitelist your IP (or `0.0.0.0/0` for development).
3. Copy the SRV connection string (`mongodb+srv://...`) into `MONGODB_URI` in `.env`.

### Install, Run, Test & Build (from `package.json`)
- `npm run install:all` — Install root, `server`, and `client` dependencies
- `npm run dev` — Start both Express API (`http://localhost:4000`) and Vite client (`http://localhost:5173`)
- `npm test` — Run `server/test/api.test.js` against the separate **`sharesphere_test`** database
- `npm run build` — Build production client bundle into `client/dist`
- `node server/src/seed/migrateRequestOwners.js` — Dry-run backfill for `BorrowRequest.ownerId` (pass `--apply` to write updates)

> [!CAUTION]
> **Data-Resetting Commands**: `npm run seed` and `npm run setup` (which runs `install:all` + `seed`) **delete all documents** in `users`, `resources`, `borrowrequests`, `requestevents`, and `ratings` in the `sharesphere` database and replace them with demo data. Do **not** run them against a database with live user data.

## Demo Accounts
All demo accounts (created only if you run `npm run seed`) use password **`demo1234`**:
- `aisha@sharesphere.demo` — Aisha Khan (North Campus Hostel)
- `rahul@sharesphere.demo` — Rahul Verma (Greenpark Residency)
- `meera@sharesphere.demo` — Meera Nair (Maplewood Apartments)

## Troubleshooting & Known Limitations
- **MongoDB SRV DNS on Windows (`querySrv ETIMEOUT` / `ECONNREFUSED`)**: `server/src/config/db.js` automatically falls back to `1.1.1.1` / `8.8.8.8` when Node's DNS resolver defaults to loopback. Ensure outbound network access to Atlas is allowed.
- **Transactions Require Replica Set**: `POST /api/requests`, `PATCH /api/requests/:id/approve`, and `PATCH /api/requests/:id/reject` use `session.withTransaction(...)`, which requires MongoDB Atlas or a local replica set.
- **Image Uploads**: Listings accept optional external `imageUrl` links rather than binary file uploads; items without an image render a category-specific gradient and icon.
- **No Real-Time Push**: Status updates refresh after actions, on window focus, and via cross-tab `storage` events rather than WebSockets.
