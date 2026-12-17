# ShareSphere

**ShareSphere** is a community resource-sharing web application for college students and local residents. Members can list idle items (electronics, tools, books, kitchenware, sports & event gear), request conflict-free borrow dates, track returns, and build a transparent Trust Score.

## Stack
- **Client**: React 19, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), `react-router`, `motion`, `recharts`, `lucide-react`
- **Server**: Node.js 24, Express 5, MongoDB Atlas with Mongoose, `zod`, `jsonwebtoken`, `bcryptjs`, `@google/genai`

## Setup & Commands

1. Copy `.env.example` to `.env` (already created) and paste your MongoDB Atlas connection string into `MONGODB_URI` (and optionally `GEMINI_API_KEY`).
2. Install all dependencies and seed the database:
   ```bash
   npm run setup
   ```
3. Start both API (`:4000`) and Vite dev server (`:5173`):
   ```bash
   npm run dev
   ```
4. Other useful scripts:
   - `npm run seed` — reset and reseed the `sharesphere` database with 8 members, 20 items, and requests in all statuses
   - `npm test` — run the `node:test` API test suite against the separate `sharesphere_test` database
   - `npm run build` — build the production React bundle in `client/dist`

## Demo Accounts
All demo accounts use the password **`demo1234`**:
- `aisha@sharesphere.demo` — Aisha Khan (North Campus Hostel)
- `rahul@sharesphere.demo` — Rahul Verma (Greenpark Residency)
- `meera@sharesphere.demo` — Meera Nair (Maplewood Apartments)

## 5-Minute Demo Script
1. **Landing Page (`/`)**: Highlight the live community stats (`/api/public-stats`), category grid, and click **Try as Aisha** to log in immediately.
2. **Explore & Smart Need Matcher (`/explore`)**:
   - Use the **Smart Need Matcher** (e.g., type *"weekend camping trip"* or *"need a camera"*) to see up to 5 available matches with reasons (automatically falls back to **Basic mode** if `GEMINI_API_KEY` is unset or times out after 8s).
   - Filter by category, availability, or sort order and notice URL query params update.
3. **Request & Conflict Protection (`/resources/:id`)**:
   - Open an available item, view the owner's Trust Ring and booked dates, and submit a borrow request.
4. **Dashboard & Two-Party Handover (`/dashboard`)**:
   - As Aisha, see the **Needs your attention** panel (e.g., an unrated returned loan), rate Kabir's badminton rackets, and inspect the activity timeline.
   - Log out and click **Try as Rahul** on `/` or `/login`: see Aisha's pending request for the Canon DSLR and Meera's `RETURN_PENDING` projector awaiting confirmation. Approve or confirm return in one click.
5. **Add Item with Listing Assistant (`/resources/new`)**:
   - Type a title like *"Electric Kettle"* and click **Auto-fill details** to populate category, description, tags, max days, and condition tips, with a live card preview.
6. **Impact & Profile (`/impact`, `/profile/:id`)**:
   - View total ₹ value shared, category & monthly charts, top lenders leaderboard, and the full 0–100 Trust Score breakdown.

## Known Limitations
- **Image Uploads**: Listings accept optional external `imageUrl` links rather than binary file uploads; items without an image render a category-specific gradient and icon.
- **No Real-Time Push**: Status updates appear after an action or page refresh rather than over WebSockets.
- **MongoDB Replica Set Required for Transactions**: `POST /api/requests` and `PATCH /api/requests/:id/approve` use `session.withTransaction(...)`, which requires MongoDB Atlas or a local replica set.
