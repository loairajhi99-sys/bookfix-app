# BookFix

Arabic (RTL) car-maintenance booking marketplace for Riyadh: customers, workshops and admin.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- Web: `artifacts/bookfix`; API: `artifacts/api-server/src/routes`
- DB schema: `lib/db/src/schema/tables.ts`; API contract: `lib/api-spec/openapi.yaml`
- Product source documents: `attached_assets/`

## Architecture decisions

- Scope follows the MVP architecture document: no online payment, Absher, GPS tracking or pickup/delivery, although the journey PDFs show them.
- Clerk sign-in (email/Google) stands in for phone OTP until an SMS provider is chosen.
- Admin accounts come from the `ADMIN_EMAILS` env var (verified emails). A role switcher exists in development only.
- Photo upload stays hidden until App Storage is provisioned (`PRIVATE_OBJECT_DIR`).

## Product

Request, quote, accept, repair, complete, review; workshop verification, commissions and complaints.

## User preferences

The user writes in Gulf Arabic.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
