# Faizee Motors Rental Management System

A full-stack motorcycle rental management platform for Faizee Motors, built with React + Express + PostgreSQL.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port from env)
- `pnpm --filter @workspace/faizee-motors run dev` — run the frontend (port from env)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, wouter, TanStack Query, Recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- PDF: pdfkit
- Email: nodemailer
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/bookings.ts` — Database schema
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/lib/pdf.ts` — PDF generation
- `artifacts/api-server/src/lib/email.ts` — Email sending
- `artifacts/api-server/src/lib/session.ts` — Admin session management
- `artifacts/faizee-motors/src/pages/` — Frontend pages

## Architecture decisions

- Session-based auth with in-memory token store (admin-only, single account)
- Files stored in `./uploads/` directory on the server as binary, served via `/api/uploads/:filename`
- PDFs generated on-the-fly from booking data using pdfkit (no pre-stored PDFs)
- Signature stored as base64 PNG in the DB and embedded in signed PDFs
- pdfkit externalized from esbuild bundle (uses CJS internals incompatible with ESM bundling)

## Product

- **Customer Booking Form** (`/`) — Public form for customers to submit rental requests with document uploads
- **Admin Login** (`/admin/login`) — Secure login for faizeemotors@gmail.com
- **Admin Dashboard** (`/admin/dashboard`) — Revenue analytics, booking counts, recent bookings
- **All Bookings** (`/admin/bookings`) — Searchable, filterable booking list
- **Booking Detail** (`/admin/bookings/:id`) — Full customer info, approve/reject, assign vehicle/dates/amounts, PDF, email
- **Signature Page** (`/sign/:id`) — Public page for customers to sign digitally

## User preferences

- Admin email: faizeemotors@gmail.com
- Default admin password: faizee2025 (change via ADMIN_PASSWORD env var)
- SMTP email config via env vars: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
- Custom admin email via ADMIN_EMAIL env var

## Gotchas

- pdfkit must remain in the `external` list in `artifacts/api-server/build.mjs` — it uses @swc/helpers internally which conflicts with ESM bundling
- Always run codegen after changing `lib/api-spec/openapi.yaml`
- Uploads directory is created automatically at `./uploads/` relative to the API server working directory

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
