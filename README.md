# Days 1-2: Schema + Auth

## Setup
```bash
npm install
cp .env.example .env   # fill in real secrets
npm run dev
```
Requires a running MongoDB instance (local or Atlas) at `MONGO_URI`.

## Schemas (`src/models/`)

| Model    | Purpose | Key design notes |
|----------|---------|-------------------|
| `User`   | Owners, renters, admins | `role` enum (`owner`/`renter`/`admin`), password hashed via bcrypt pre-save hook, `refreshTokenHash` stores only a hash of the current refresh token (rotation + revocation support) |
| `Listing`| Properties owners publish | `owner` ref, GeoJSON `location` (2dsphere index) for map/near-me search, `blockedDates` for manual availability blocking, `isActive` for soft unpublishing |
| `Booking`| A renter's reservation of a listing for a date range | Denormalizes `owner` alongside `listing`/`renter` so "bookings for my listings" doesn't require a join; snapshots pricing (`priceBreakdown`) so later price edits don't retroactively change past bookings; `status` lifecycle: `pending → confirmed → completed`, or `cancelled`/`rejected` |
| `Payment`| Payment attempts tied to a booking | `providerTransactionId` unique+sparse (won't collide before a provider ID exists on retries); tracks partial refunds |
| `Review` | Renter's review of a completed stay | One review per `booking` (unique index), optional `ownerResponse` for public replies |

All models use `timestamps: true` for `createdAt`/`updatedAt`, and indexes are set on the fields you'll actually filter/sort by (owner lookups, status, city, price, geo).

## Auth (`src/middleware/auth.js`, `src/controllers/authController.js`)

- **Access tokens**: short-lived JWT (default 15m), sent in the response body, expected on the client as `Authorization: Bearer <token>`.
- **Refresh tokens**: long-lived JWT (default 30d), stored in an `httpOnly`, `sameSite=strict` cookie — never exposed to JS. Only a SHA-256 hash of it is stored in Mongo, so a DB leak alone can't be replayed.
- **Rotation**: every `/api/auth/refresh` call issues a new refresh token and invalidates the old hash, limiting the blast radius of a stolen token.
- **Role-based access**: `authorize(...roles)` middleware checks `req.user.role`. `requireOwner` / `requireRenter` are convenience wrappers (admins pass both). See `src/routes/listingRoutes.js` for a real example — creating a listing requires `owner`, and updating one additionally checks the requester actually owns that specific listing.

### Endpoints
```
POST /api/auth/register   { name, email, password, role? }
POST /api/auth/login      { email, password }
POST /api/auth/refresh    (reads refresh cookie)
POST /api/auth/logout     (revokes refresh token)
GET  /api/auth/me         (requires Authorization header)

GET   /api/listings           (public)
POST  /api/listings           (owner/admin only)
PATCH /api/listings/:id       (owner of that listing, or admin)
```

## Next steps (not in this drop)
- Booking creation logic with overlap checking against existing bookings + `blockedDates`
- Payment provider integration (Stripe webhook handling)
- Review creation tied to `completed` bookings only
- Input validation with `express-validator` on all write routes
