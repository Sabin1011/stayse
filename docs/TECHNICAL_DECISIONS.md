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


## Decisions for the upcoming booking/payment phase — 2026-11-30

The following are decisions for upcoming implementation. They do not claim that booking/payment code or these integrations already exist.

| Area | Decision | Boundary |
|---|---|---|
| Browser-to-backend | Keep REST through Nginx | React continues using the existing `/api` gateway pattern. |
| Booking/payment persistence | PostgreSQL is authoritative | Booking and payment state require durable relational transactions and concurrency protection. |
| Payment provider | Stripe Checkout test mode for the initial demo | Keep provider operations behind an application port/adapter. |
| Payment confirmation | Verify Stripe webhook signatures; process events idempotently | Never confirm a booking solely from a frontend success redirect. |
| Internal service communication | REST initially; selective gRPC later | Hide transport-specific clients behind application interfaces. |
| Async messaging | Defer RabbitMQ until asynchronous consumers are needed | Candidate events: `BookingConfirmed`, `BookingCancelled`, `PaymentSucceeded`, `PropertyApproved`. |
| Fast temporary data | Defer Redis until a concrete need exists | Candidate uses: cache, rate limiting, ephemeral state, coordination. It is not the booking/payment source of truth. |
| Service ownership | Booking Service owns booking state; Properties Service owns property/listing data | Property information can be queried from Properties Service; confirmed reservations belong to Booking Service. |
| Event reliability | Consider Transactional Outbox when RabbitMQ is introduced | Keep committed database state and event publication consistent. |

### Selective gRPC candidates

1. Properties Service → Auth Service: host-role assignment is described in prior project history as an internal HTTP integration. Inspect the current adapter before migrating it.
2. Booking Service → Properties Service: retrieve bookable property facts such as published status, capacity, and pricing/unit metadata. Booking inventory and reservation state remain owned by Booking Service.
3. AI Recommendation Service → Properties/Search: consider typed internal candidate-retrieval calls when those services are implemented.

Keep REST for React and the Nginx edge. gRPC is an optional internal transport, not a prerequisite for the booking MVP.
