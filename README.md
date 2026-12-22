# NUMBEROUT

NUMBEROUT is a real-time multiplayer number prediction game for virtual points. It has no deposits, withdrawals, payment provider, or real-money transaction paths.

## Run locally

Use Node.js 20.9 or newer. Start MongoDB as a replica set (MongoDB Atlas works), start Redis, and make a local environment file:

```powershell
Copy-Item .env.example .env.local
```

Fill in `.env.local` with Clerk keys, a replica-set MongoDB URI, and a Redis URL. Keep the room creation code set to `8020` unless you deliberately change it in both the deployment configuration and your host instructions. The app validates this value on the server.

In the Clerk Dashboard:

1. Enable Google as a social sign-in provider and enable the sign-in methods you want.
2. Set both the web session **Maximum lifetime** and **Inactivity timeout** to 12 hours. Clerk applies these settings to sessions created after the change; revoke any existing sessions if they also need the new limit. A custom maximum lifetime on a production instance may require a paid Clerk plan.

Then install and start the app:

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. The Next.js custom Node server hosts both the App Router and Socket.IO. For production, set `NODE_ENV=production`, provide Redis and MongoDB replica-set services, set `APP_URL` to the public HTTPS origin, and run `npm run build` followed by `npm start`. Deploy this as a persistent Node.js service; a serverless-only deployment cannot host the Socket.IO process.

If `MONGODB_URI` is missing, the web server still starts so you can view the interface, but room and game APIs return a setup error until a reachable MongoDB replica-set URI is configured. Restart the server after editing `.env.local`.

## Services and environment

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk browser SDK and authentication UI |
| `CLERK_SECRET_KEY` | Server-side Clerk identity verification |
| `MONGODB_URI` | Persistent MongoDB source of truth; transactions require a replica set |
| `REDIS_URL` | Per-user/IP rate limits and the Socket.IO Redis adapter |
| `ROOM_CREATION_PASSWORD` | Server-checked room creation code; default deployment value is `8020` |
| `APP_URL` | Exact allowed browser origin for Socket.IO |
| `PORT` | Node server port (defaults to `3000`) |

Redis is optional only in local development, where rate limits use a process-local fallback and Socket.IO stays on one process. Production startup fails without Redis.

## Architecture

- `app/` contains the landing page, room dashboards, Clerk pages, and authenticated route handlers.
- `components/` contains the responsive Neo-Brutalist interface and real-time room client.
- `models/` stores users, rooms, memberships, join requests, rounds, and immutable result snapshots.
- `lib/` contains MongoDB/Redis connections, validation, rate limits, authentication helpers, and payout rules.
- `server.js` runs Next.js with an authenticated, room-scoped Socket.IO server and optional Redis adapter.
- `proxy.js` protects private page and API paths. Route handlers independently verify the user and enforce room membership or admin ownership.

Game state is persisted in MongoDB. Socket.IO only distributes committed changes and presence; it is not the source of truth. Locking, number generation, payouts, round resets, and room deletion run on the server. Critical round transitions use MongoDB transactions.

## Game flow

1. A signed-in host creates a room using the room code.
2. A player submits their display name, virtual bet, and three distinct numbers. The request remains pending until the host approves it.
3. The player can save new numbers while the round is open. The server rejects edits after the host locks the round.
4. The host generates one cryptographically secure number. The server stores the draw and computes all payouts exactly once.
5. Reset creates the next round while keeping approved memberships. Deleting a room removes its requests, players, rounds, and results, then disconnects its sockets.

The result multiplier is 4× for a first-position match, 2× for a second-position match, 1× for a third-position match, and 0× for no match. Net profit is payout minus the original virtual bet.
