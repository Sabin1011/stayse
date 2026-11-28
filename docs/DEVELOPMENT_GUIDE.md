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
- Keep an `.env.example` with variable names and safe placeholders if the project needs a reproducible setup guide. The uploaded archive did not include one.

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
