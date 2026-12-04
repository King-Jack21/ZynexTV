# SlopChat 🟨

**Neobrutalist random video chat (Omegle-style) on Next.js 14 (App Router) + Upstash Redis polling.**

No Socket.IO, no long-running Node server — everything runs on Vercel serverless functions. Matchmaking, WebRTC signaling and text chat all move through Redis polling.

---

## Features

- **Mandatory Google OAuth** (NextAuth v4, Upstash adapter for sessions)
- **Two separate Upstash Redis databases**: one for auth/sessions, one for queue + signaling + chat
- **Redis polling architecture**:
  - Matchmaking queue polled every 2 s (`/api/match`)
  - WebRTC SDP + ICE signaling polled every 1.5 s (`/api/signal`)
  - Text chat polled every 1.5 s (`/api/chat`)
  - Room teardown on STOP / NEXT (`/api/cleanup`)
- **Omegle mechanics**: START queue, NEXT (swipe left on mobile / drag left on desktop / button), STOP (releases the camera)
- **Standard WebRTC** with Google STUN, local + remote video, draggable local PiP, mic mute toggle
- **Neobrutalism design system**: hard black borders, offset hard shadows, solid yellow/cyan/pink/lime palette
- **Animations, one job each**: Vanta.net hero background · Rough Notation on the hero title word · Lottie in Features · Framer Motion on feature cards · Lenis smooth scroll on landing only

---

## Project structure

```
slopchat/
├── middleware.ts                  # Protects /app (redirects unauthenticated users to /login)
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── .env.example
├── package.json
├── README.md
└── src/
    ├── app/
    │   ├── layout.tsx
    │   ├── globals.css
    │   ├── page.tsx               # Landing (Hero + Features + CTA)
    │   ├── login/page.tsx         # Google sign-in
    │   ├── app/page.tsx           # Video chat main container
    │   └── api/
    │       ├── auth/[...nextauth]/route.ts
    │       ├── match/route.ts
    │       ├── signal/route.ts
    │       ├── chat/route.ts
    │       └── cleanup/route.ts
    ├── lib/
    │   ├── auth.ts                # NextAuth options + Google provider
    │   ├── redis-auth.ts          # Redis client #1 (AUTH ONLY)
    │   ├── redis-queue.ts         # Redis client #2 (QUEUE/SIGNAL/CHAT)
    │   └── lottie-data.ts
    ├── components/
    │   ├── Providers.tsx          # SessionProvider
    │   ├── ui/Button.tsx
    │   ├── ui/Card.tsx
    │   ├── landing/Hero.tsx       # Vanta.net + Rough Notation
    │   ├── landing/Features.tsx   # Framer Motion + Lottie
    │   └── chat/
    │       ├── VideoPane.tsx
    │       ├── ChatBox.tsx
    │       └── Controls.tsx
    ├── hooks/
    │   ├── useWebRTC.ts           # Polling + RTCPeerConnection core logic
    │   ├── useLenis.ts
    │   └── useSwipe.ts
    └── types/
        ├── next-auth.d.ts
        └── vanta.d.ts
```

---

## 1. Local setup

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev
```

Open http://localhost:3000.

## 2. Google OAuth credentials

1. Go to the [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials).
2. Create an **OAuth client ID** (Web application).
3. Authorized redirect URI (local):
   `http://localhost:3000/api/auth/callback/google`
4. Production redirect URI:
   `https://your-domain.vercel.app/api/auth/callback/google`
5. Copy the **Client ID** and **Client secret** into `.env.local`.

## 3. Upstash Redis — create TWO databases

At [console.upstash.com](https://console.upstash.com/redis):

| Database | Purpose | Env vars |
|---|---|---|
| Redis #1 | NextAuth sessions / users / accounts | `UPSTASH_REDIS_AUTH_URL`, `UPSTASH_REDIS_AUTH_TOKEN` |
| Redis #2 | Matchmaking queue, room state, SDP/ICE signals, chat messages | `UPSTASH_REDIS_QUEUE_URL`, `UPSTASH_REDIS_QUEUE_TOKEN` |

Copy the `REDIS URL` and `REDIS TOKEN` (REST API, not the TCP endpoint) from each database into `.env.local`.

## 4. Environment variables (`.env.local`)

```bash
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=<openssl rand -hex 32>

GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

UPSTASH_REDIS_AUTH_URL=https://...upstash.io
UPSTASH_REDIS_AUTH_TOKEN=...

UPSTASH_REDIS_QUEUE_URL=https://...upstash.io
UPSTASH_REDIS_QUEUE_TOKEN=...
```

## 5. Deploy to Vercel

1. Push the repo to GitHub/GitLab.
2. Import the project in Vercel (framework preset: **Next.js**).
3. Add every variable from `.env.example` in **Project → Settings → Environment Variables**.
4. Set the production `NEXTAUTH_URL` to your real domain and add the production Google redirect URI.
5. Deploy. No build flags or serverless function configuration needed — all routes are standard App Router route handlers.

> Camera/mic require HTTPS (or localhost). Vercel provides HTTPS automatically.

---

## How the polling flow works

1. **START** → `getUserMedia({ video, audio })` → `POST /api/match` pushes the user id onto the `queue` list.
2. Client polls `GET /api/match?userId=…` every 2 s. When two users are queued, the server pops both, creates a `roomId`, and stores a pending match per user; both clients receive `{ roomId, role }`.
3. **user1 (offerer)** creates an SDP offer and `POST /api/signal` stores it at `sig:{roomId}:offer`. **user2 (answerer)** polls, receives the offer, answers, and stores `sig:{roomId}:answer`. ICE candidates travel on `sig:{roomId}:ice_user1` / `sig:{roomId}:ice_user2`.
4. Chat messages are appended to `chat:{roomId}`; clients poll with their last message id.
5. **STOP / NEXT** calls `POST /api/cleanup`, which deletes every room key and removes the user from the queue; the WebRTC peer closes and camera tracks stop on STOP.

## Scripts

```bash
npm run dev      # local development
npm run build    # production build (Vercel runs this automatically)
npm run start    # production server locally
```
