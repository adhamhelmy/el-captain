# El Captain

Fitness class discovery and booking platform. Studios and private coaches post classes; users search, browse, and book.

---

## Roles

| Role | Description |
|------|-------------|
| `USER` | Searches and books classes, requests private sessions from coaches |
| `STUDIO` | Studio or gym owner — posts group classes, manages profile |
| `COACH` | Private coach — posts classes, receives and responds to session requests |
| `ADMIN` | Platform administrator — manages all users and classes |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript 5, React 19 |
| UI | Mantine v9 |
| Auth | NextAuth v4 (credentials provider, JWT) |
| ORM | Prisma v6 |
| Database | Supabase (PostgreSQL) |
| Monorepo | Turborepo + npm workspaces |
| Deployment | Vercel |

---

## Project Structure

```
el-captain/
├── apps/
│   └── web/                  # Next.js application
│       ├── app/
│       │   ├── (frontend)/   # UI pages
│       │   │   ├── page.tsx              # Homepage / class search
│       │   │   ├── classes/[id]/         # Class detail + booking
│       │   │   ├── clients/[id]/         # Studio public profile
│       │   │   ├── coaches/[id]/         # Coach public profile
│       │   │   ├── auth/                 # Login + register
│       │   │   └── dashboard/            # Role-specific dashboards
│       │   │       ├── admin/            # ADMIN overview
│       │   │       ├── bookings/         # USER bookings (upcoming/past)
│       │   │       ├── classes/          # STUDIO/COACH class management
│       │   │       ├── sessions/         # COACH session requests
│       │   │       └── profile/          # STUDIO/COACH profile edit
│       │   └── (backend)/
│       │       └── api/                  # API routes
│       ├── components/                   # Shared React components
│       ├── lib/                          # prisma.ts, auth.ts
│       └── prisma/
│           ├── schema.prisma
│           └── migrations/
└── packages/
    └── types/                # Shared TypeScript interfaces (ClassDTO, etc.)
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- Docker, for the local development database
- The live site uses a Supabase project (PostgreSQL); local development never touches it

### Environment Variables

Copy `apps/web/.env.example` to `apps/web/.env` and fill in:

```env
# Local development database (see Database below). On Vercel these are the Supabase pooler (6543) and direct (5432) URLs.
DATABASE_URL="postgresql://elcaptain:elcaptain@localhost:5442/el_captain_dev"
DIRECT_URL="postgresql://elcaptain:elcaptain@localhost:5442/el_captain_dev"

# Generate with: openssl rand -base64 32
NEXTAUTH_SECRET="..."

# next-auth takes its base URL from the request (always on Vercel), so no NEXTAUTH_URL is needed
AUTH_TRUST_HOST=true

# Base URL for links in emails
APP_URL="http://localhost:3000"

# Email via Resend. Leave empty locally: emails (with their links) print to the server console.
RESEND_API_KEY=""
MAIL_FROM="El Captain <no-reply@el-captain.app>"
```

### Install & Run

```bash
npm install
cd apps/web && npm run dev
```

### Database

Development uses its own Postgres in Docker, so nothing you do locally reaches el-captain.app:

```bash
# Once: start the dev database (it restarts with Docker)
docker run -d --name el-captain-postgres --restart unless-stopped \
  -e POSTGRES_USER=elcaptain -e POSTGRES_PASSWORD=elcaptain -e POSTGRES_DB=el_captain_dev \
  -p 127.0.0.1:5442:5432 -v el-captain-pgdata:/var/lib/postgresql/data postgres:17

# Apply migrations (uses DIRECT_URL)
cd apps/web && npx prisma migrate dev

# Seed with sample data, then the test accounts (password test1234)
cd apps/web && npm run db:seed && npm run db:seed:test
```

The live database is only changed by deploys: Vercel runs `prisma migrate deploy` on every build.

---

## Deployment (Vercel)

1. Push repo to GitHub
2. Import in [vercel.com/new](https://vercel.com/new)
3. Set build command: `cd apps/web && npm run build:prod`
4. Set output directory: `apps/web/.next`
5. Add env vars: `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_SECRET`, `APP_URL`, `RESEND_API_KEY`, `MAIL_FROM`

`build:prod` runs `prisma migrate deploy` (applies migrations), `prisma generate`, then `next build`. `vercel.json` uses it, so every deploy migrates the database; it needs `DIRECT_URL` (migrations can't run through the pooler).

---

## API Reference

See [docs/api.md](docs/api.md) for full endpoint documentation.

---

## Data Model

```
User ──< Booking >── Class
 │                    │
 ├── ClientProfile    └── (posted by STUDIO or COACH user)
 ├── CoachProfile
 └──< SessionRequest >── (to a COACH user)
```

- A `Class` is posted by a `User` with role `STUDIO` or `COACH`
- A `Booking` links a `USER` to a `Class` (unique per user/class)
- A `SessionRequest` links a `USER` to a `COACH` (message-based, not time-specific)
