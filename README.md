# Winners Chapel International Adams — Church Management System

A dual-mode web application: a **public static homepage** for visitors and a
**React-based admin panel** for church staff to manage members, attendance,
finances, ministries, events, and more.

## Architecture

| Route | What | Audience |
|-------|------|----------|
| `/` | Static HTML homepage (`static/index.html`) | All visitors |
| `/admin` | Church management SPA (React + Vite) | Church admins |
| `/api/*` | Backend API (Express + Drizzle ORM) | Authenticated users |

The admin SPA is built with `base: /admin/`, so all assets load from
`/admin/assets/...` and the two sections never collide.

## Default Admin Login

| Field    | Value    |
|----------|----------|
| Username | `admin`  |
| Password | `admin123` |

> **Change these on first login in production.** The server seeds this account
> automatically on startup and resets the password to `admin123` if an `admin`
> user already exists with a different hash.

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Create .env (or copy the dev defaults)
cp .env.example .env   # if .env.example exists, otherwise create manually

# 3a. Full dev server (homepage + admin + API, needs DATABASE_URL)
npm run dev

# 3b. Quick preview (homepage + admin shell, NO database needed)
node preview-static.cjs
# then open http://127.0.0.1:5000
```

### Environment Variables (`.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes (full mode) | PostgreSQL connection string |
| `SESSION_SECRET` | Recommended | Session signing secret (auto-generated in dev if unset) |
| `CHURCH_NAME` | No | Display name (default: "Winners Chapel International Adams") |
| `SMTP_FROM` | No | Sender address for email notifications |
| `PORT` | No | Server port (default: 5000) |

## Production Deployment (Render)

The repo is pre-configured for Render via `render.yaml`:

```bash
# 1. Push to GitHub
git push origin main

# 2. In Render dashboard → New → Web Service → connect your repo
#    Render auto-detects render.yaml
```

**Render provisions automatically:**
- Node.js web service (`npm run build` → `node ./dist/index.cjs`)
- PostgreSQL database (`wcia-db`, free tier, Oregon)
- Auto-deploy on push, health check at `/api/user`

**Required env vars in Render dashboard:**
- `SESSION_SECRET` (set `generateValue: true` in render.yaml)
- `DATABASE_URL` (auto-linked from the database)

### Build Process

`npm run build` runs `script/build.ts`:
1. Vite builds the React admin → `dist/public/`
2. esbuild bundles the server → `dist/index.cjs`
3. Both are deployed together as a single Node.js service

## Project Structure

```
├── client/                  # React admin SPA (Vite + Wouter + React Query)
│   ├── src/
│   │   ├── pages/           # Dashboard, Members, Attendance, etc.
│   │   ├── components/      # UI components (Radix-based)
│   │   ├── hooks/           # use-auth, use-members, use-attendance, etc.
│   │   └── lib/             # queryClient, utils
│   └── index.html           # Admin HTML shell
├── server/                  # Express API + static serving
│   ├── index.ts             # HTTP server entry point
│   ├── routes.ts            # Auth + all API routes
│   ├── storage.ts           # Drizzle data-access layer
│   ├── db.ts                # PostgreSQL connection
│   ├── static.ts            # Production static file serving
│   └── vite.ts              # Dev-mode Vite middleware
├── shared/
│   ├── schema.ts            # Drizzle table definitions (shared types)
│   └── routes.ts            # API route definitions + Zod schemas
├── static/                  # Public homepage (served at /)
│   ├── index.html
│   ├── images/
│   └── assets/
├── dist/                    # Build output (gitignored, regenerated)
├── migrations/              # Drizzle SQL migrations
├── drizzle.config.ts
├── vite.config.ts           # base: /admin/ for production builds
├── render.yaml              # Render deployment config
└── package.json
```

## Tech Stack

- **Frontend:** React 18, Wouter (routing), TanStack Query, Tailwind CSS, Radix UI
- **Backend:** Node.js, Express, Passport (local auth), express-session
- **Database:** PostgreSQL, Drizzle ORM
- **Build:** Vite (client), esbuild (server), TypeScript

## License

MIT
