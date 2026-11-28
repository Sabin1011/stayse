# Stayse Technical Decisions

This file records decisions confirmed by source code in the 2026-11-17 repository snapshot. Proposed or historical plans are not treated as implemented decisions unless the source confirms them.

| Area | Observed decision | Evidence / location |
|---|---|---|
| Monorepo | pnpm workspace with `apps/*`, `services/*`, `packages/*` | `pnpm-workspace.yaml` |
| Frontend | React + TypeScript + Vite | `apps/web/package.json`, Vite config |
| Frontend state | Redux Toolkit; auth state contains access token, user, initialization flag | `apps/web/src/app/store/` |
| Frontend routing | React Router with guest, protected, and role-based route guards | `apps/web/src/app/router/` |
| Frontend API | Axios base URL `/api`, credentials enabled, bearer token from Redux | `apps/web/src/services/api/axiosInstance.ts` |
| Auth architecture | Domain/application/presentation/infrastructure separation with DI composition | `services/auth-service/src/` |
| Auth database | PostgreSQL using `pg` | `services/auth-service/src/infrastructure/database/postgres/` |
| Properties architecture | Domain/application/presentation/infrastructure separation | `services/properties-service/src/` |
| Properties database | MongoDB using Mongoose | `services/properties-service/src/infrastructure/database/mongodb/` |
| Password hashing | bcrypt | Auth service DI and security adapter |
| Access token | JWT | Auth service security adapters |
| Refresh session | HTTP-only `stayse_refresh` cookie, seven-day max age, SameSite Lax | `services/auth-service/src/config/cookie.config.ts` |
| Email | Nodemailer adapter | `services/auth-service/src/infrastructure/email/` |
| OTP | Crypto OTP generator and HMAC OTP hasher | Auth service security adapters |
| Profile/property images | Cloudinary adapters | Auth and properties infrastructure |
| Edge routing | Nginx reverse proxy | `infrastructure/nginx/nginx.conf` |
| Local orchestration | Docker Compose | `docker-compose.yaml` |

## Decisions not confirmed by this snapshot

- Whether RabbitMQ is actively used (an `infrastructure/rabbitmq/` directory exists but no files were present).
- Implemented architecture/database choices for AI, booking, and messaging services (no source files were present).
- Whether the current deployment is still AWS EC2 or any production host details.
- Any current Git branching strategy or naming convention (Git metadata was excluded).
- Whether email change is implemented in a branch or uncommitted local work; no email-change route appeared in the uploaded auth routes.
