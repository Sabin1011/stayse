# Stayse Development Guide

## Repository and package manager

- Local project path used in prior instructions: `~/stayse`
- Workspace manager: pnpm `10.34.7` (declared in root `package.json`)
- Workspace packages: `apps/*`, `services/*`, `packages/*`

## Common commands

From repository root:

```bash
cd ~/stayse
pnpm install
```

Frontend:

```bash
pnpm --filter web dev
pnpm --filter web build
pnpm --filter web lint
```

Auth service:

```bash
cd ~/stayse/services/auth-service
pnpm build
pnpm dev
```

Properties service:

```bash
cd ~/stayse/services/properties-service
pnpm build
pnpm test
pnpm dev
```

Docker Compose (from root; requires a valid local `.env`):

```bash
cd ~/stayse
docker compose config
docker compose up -d --build
docker compose ps
docker compose logs -f auth-service properties-service nginx
```

These are commands inferred from package scripts and Compose configuration. They were not executed as part of the archive audit.

## Important configuration

- Compose expects a root `.env` file.
- Auth service validates environment variables at startup. See `services/auth-service/src/config/env.ts`.
- Properties service reads `MONGODB_URI` and `JWT_ACCESS_SECRET` in Compose.
- Frontend API base URL is `/api`; Nginx routes auth and properties endpoints.
- Do not commit `.env`, tokens, passwords, private keys, or API secrets.
- See `.env.example` for the address search settings.

### Local host address search

Set `PROPERTY_GEOCODER_SEARCH_URL=http://nominatim:8080/search` and a random `NOMINATIM_PASSWORD` in the root `.env`. Run the following commands from the repository root.

```bash
docker compose up -d --build nominatim properties-service
docker compose logs -f nominatim
```

The default first start imports Geofabrik’s Southern India extract into a persistent Docker volume. For a smaller local import, put an `.osm.pbf` extract in `.nominatim/`, set `NOMINATIM_PBF_URL=` and `NOMINATIM_PBF_PATH=/nominatim/input/<filename>.osm.pbf`, and set `NOMINATIM_DATA_VOLUME` to a separate volume name for that dataset. Search coverage follows the imported extract. After the import, sign in as a host and search for a place in **New property → Property location**.

## Architecture conventions observed

When adding backend behaviour, follow the existing service's pattern rather than inventing a new one:
- Domain entities/value objects/errors
- Application use cases and repository/security/email interfaces
- Presentation controllers, validators, middleware, and routes
- Infrastructure implementations and dependency injection

For frontend features:
- Feature pages/components live under `apps/web/src/features/<feature>/`.
- Shared UI components live under `apps/web/src/components/ui/`.
- API functions live under `apps/web/src/services/api/` and use `axiosInstance`.
- Redux hooks are in `apps/web/src/app/store/hooks.ts`.
- Route registration is in `apps/web/src/app/router/router.tsx`.

## Change workflow

1. Inspect the exact files and current Git status before editing.
2. Work on one feature/workflow at a time.
3. Make complete, coherent changes with exact paths.
4. Run the relevant build, lint, and tests.
5. Record actual outcomes and file changes in `CHANGELOG.md`.
6. Record new architectural decisions in `TECHNICAL_DECISIONS.md`.
7. Refresh `PROJECT_CONTEXT.md` when structure, configuration, APIs, or architecture materially change.

## Git state

The initial project ZIP excluded `.git`, so this guide cannot record current branches or commits. To establish that baseline locally, run:

```bash
cd ~/stayse
git status --short --branch
git branch --show-current
git branch --list
git log -8 --oneline --decorate
```

Share the output or provide a separate `.git`-aware report. Never upload `.git` merely to expose private remote URLs or credentials; command output is sufficient for the branch baseline.


## Week 2 continuation — booking/payment implementation

### Latest Git baseline supplied on 2026-11-30

- Branch: `week-2`, upstream `origin/week-2`.
- HEAD: `3d874fa` — merge of `feature/property-schema-improvements` into `week-2`.
- Recent commits: `daae3f5`, `90ab3f0`, `5c5bcc8`.
- No modified/staged tracked files were shown.
- Two untracked files must be preserved: `property-schema-backend.txt` and `property-workflow-files.txt`.

Re-check `git status` before editing or creating a feature branch. Do not delete or overwrite untracked files.

### Booking/payment workflow order

1. Inspect the current Booking Service, Compose configuration, Nginx routes, guest property details page, and frontend API conventions.
2. Confirm the rental model (entire property vs unit types), guest capacity, pricing model, and availability ownership.
3. Define PostgreSQL migrations and booking/payment state transitions.
4. Implement booking creation and concurrency-safe availability checks.
5. Implement Stripe Checkout Session creation in test mode.
6. Implement signed webhook verification and idempotent payment processing.
7. Add guest checkout and confirmation UI.
8. Run focused service builds/tests and an end-to-end success/failure test.

Do not assume exact source paths, API shapes, or whether the Booking Service is empty until the current repository is inspected.

### Boundaries for future technology adoption

- Keep use cases independent of Express request/response objects, SQL client details, Stripe SDK objects, and gRPC generated types.
- Put REST/gRPC clients, PostgreSQL repositories, and Stripe adapters in infrastructure.
- Keep browser-to-Nginx communication REST.
- When RabbitMQ is added, design consumers for duplicate delivery, retries, dead-letter handling, and idempotency; consider a transactional outbox.
- Redis must not become the authoritative store for bookings, payments, or date inventory.

### Current-state inspection commands

```bash
cd ~/stayse
git status --short --branch
find services -maxdepth 3 -type f | sort | grep -Ei 'booking|payment'
find apps/web/src/features -maxdepth 4 -type f | grep -Ei 'booking|payment|checkout|property'
```

Use actual package scripts for builds/tests after inspecting the manifests. Record only checks that were actually run.
