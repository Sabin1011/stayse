# Stayse — Project Context

**Original archive baseline:** 2026-11-17
**Latest Git state supplied:** 2026-11-30 (`week-2`, commit `3d874fa`)
**Source:** `stayse-project.zip` uploaded for repository audit
**Repository root used in local instructions:** `~/stayse`

> This document describes only what was present in the uploaded archive. It is a snapshot, not a live view of the user's local working tree. Refresh it after meaningful changes or when the user uploads a newer snapshot.

## 1. Project overview

Stayse is an accommodation/stay marketplace with guest, host, and admin experiences. The repository is a pnpm workspace monorepo. The uploaded snapshot contains a React web application, an authentication service, and a properties service. Workspace folders for AI, booking, and messaging are present as directories in the archive listing but contain no files in this snapshot; their implementation status cannot be confirmed from this upload.

## 2. Repository layout observed

```text
stayse/
├── apps/
│   └── web/                         # React + TypeScript + Vite frontend
├── services/
│   ├── auth-service/                # Express + TypeScript + PostgreSQL
│   ├── properties-service/          # Express + TypeScript + MongoDB
│   ├── ai-service/                  # No files in uploaded snapshot
│   ├── booking-service/             # No files in uploaded snapshot
│   ├── messaging-service/           # No files in uploaded snapshot
│   └── auth-service.zip             # Nested archive; see audit notes
├── infrastructure/
│   ├── nginx/nginx.conf
│   └── rabbitmq/                    # No files observed in archive listing
├── docker-compose.yaml
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── package.json
├── .gitignore
├── .dockerignore
└── README.md
```

### Frontend feature structure

`apps/web/src/` contains:
- `app/providers/`: `AuthInitializer`, `ThemeProvider`
- `app/store/`: Redux store, auth slice, typed hooks
- `app/router/`: router, `GuestRoute`, `ProtectedRoute`, `RoleBasedRoute`
- `components/ui/`: Button, Card, Input, FormField, Badge, StatCard, PageHeader
- `components/layout/`: AuthLayout, dashboard navigation/header components
- `features/auth/`: registration, login, email verification, forgot/reset password, validation, auth hooks/components
- `features/home/`: HomePage, SearchResultsPage, StayDetailsPage, site navbar/footer, search components, PropertyCard, mock data
- `features/profile/`: ProfilePage, EditProfilePage, ChangePasswordPage, profile components
- `features/host/`: host dashboard, properties, property form, image manager, types and validation
- `features/host-application/`: host application page, form, document upload and types
- `features/admin/`: host application and property administration pages/layout
- `services/api/`: Axios instance and auth/profile/property/host/admin API modules
- `styles/`: themes and component styles

## 3. Frontend stack and commands

Observed in `apps/web/package.json`:
- React `^19.3.1`, React DOM `^19.3.1`
- TypeScript `~6.0.3`
- Vite `^8.3.4`
- React Router DOM `^7.18.5`
- Redux Toolkit `^2.13.0`, React Redux `^9.3.1`
- Axios `^1.21.0`
- React Hook Form `^7.91.0`, Zod `^4.6.7`, `@hookform/resolvers` `^7.0.1`
- Tailwind Vite integration `^4.3.3`, lucide-react `^1.66.0`

Scripts:
- `pnpm --filter web dev`
- `pnpm --filter web build`
- `pnpm --filter web lint`

The root workspace declares `apps/*`, `services/*`, and `packages/*`; package manager is `pnpm@10.34.7`.

## 4. Backend services observed

### Auth Service

Path: `services/auth-service/`

- Node.js / TypeScript / Express 5
- PostgreSQL via `pg`
- Clean/hexagonal-style separation visible in `domain`, `application`, `presentation`, `infrastructure`
- Password hashing: bcrypt
- JWT access tokens; refresh token stored in an HTTP-only cookie
- OTP generation and HMAC hashing
- Nodemailer email sender
- Google sign-in integration
- Cloudinary profile image storage
- Dependency wiring in `src/infrastructure/di/container.ts`
- SQL migrations in `database/migrations/`

Scripts: `build`, `start`, `dev`; test script currently prints that no test is specified and exits non-zero.

### Properties Service

Path: `services/properties-service/`

- Node.js / TypeScript / Express 5
- MongoDB via Mongoose
- Clean Architecture separation visible in `domain`, `application`, `presentation`, `infrastructure`
- Cloudinary property images
- Local private-document storage for host application documents
- JWT access-token verification
- Use cases for public property browsing, host property management, host applications, and admin review

Scripts: `build`, `start`, `dev`, and a targeted Node test using `tsx --test`.

### Other service folders

`ai-service`, `booking-service`, and `messaging-service` have no source files in this archive snapshot. Do not assume their implementation, APIs, or database choices until a later repository snapshot confirms them.

## 5. Frontend authentication and routing observed

- Redux auth state: `accessToken`, `user`, `isInitialized`.
- `AuthInitializer` calls refresh-token endpoint, stores the new access token, then fetches `/auth/me`; it marks initialization complete in `finally`.
- `ProtectedRoute` waits for initialization and redirects missing access tokens to `/login`.
- `GuestRoute` waits for initialization and redirects authenticated users to `/`.
- `RoleBasedRoute` checks `user.roles` against allowed roles.
- Axios base URL is `/api`, `withCredentials: true`; request interceptor attaches the Redux access token. A 401 response can trigger a shared refresh request and retry.
- Refresh cookie name is `stayse_refresh`; cookie options in auth service set HTTP-only, SameSite Lax, path `/api/auth`, seven-day max age, and `secure` in production.

### Routes present

Guest-only: `/register`, `/verify-email`, `/login`.

Password recovery public routes: `/forgot-password`, `/verify-reset-otp`, `/reset-password`.

Authenticated: `/account/profile`, `/account/profile/edit`, `/account/change-password`.

Guest/host: `/`, `/search`, `/stays/:propertyId`.

Guest: `/host-application`.

Host: `/host/dashboard`, `/host/application`, `/host/properties`, `/host/properties/new`, `/host/properties/:propertyId/edit`.

Admin: `/admin/dashboard`, `/admin/host-applications`, `/admin/host-applications/:applicationId`, `/admin/properties`, `/admin/properties/:propertyId`.

## 6. API routing and infrastructure

Frontend Axios uses `/api` as its base URL.

Nginx is configured to route:
- `/api/auth/*` to `auth-service:3000`, rewriting to `/auth/*`.
- `/api/properties/*` to `properties-service:3001`, rewriting to `/properties/*`.
- `/api/admin/host-applications*` and `/api/admin/properties*` to the properties service.

Docker Compose defines:
- PostgreSQL 17 (`stayse-postgres`)
- MongoDB 8.2 (`stayse-mongodb`)
- `auth-service`
- `properties-service`
- Nginx (`stayse-nginx`)

Named volumes include `stayse_staywise_postgres_data` (external), `stayse_mongodb_data`, and `properties_documents`.

The Compose file references a root `.env`, but `.env` was excluded from the uploaded archive. Never put secret values in these docs.

## 7. Auth endpoints confirmed from auth service routes

- `POST /auth/register`
- `POST /auth/forgot-password`
- `POST /auth/verify-reset-otp`
- `POST /auth/reset-password`
- `POST /auth/change-password` (authenticated)
- `POST /auth/verify-email`
- `POST /auth/resend-otp`
- `POST /auth/test-email`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me` (authenticated)
- `PATCH /auth/profile` (authenticated)
- `POST /auth/google`
- `POST /auth/profile/image` (authenticated)
- `POST /auth/internal/users/assign-role` (internal-service auth)

## 8. Password recovery security behaviour confirmed in source

The uploaded auth-service source shows:
- Forgot-password request normalizes email and looks up the account.
- OTP is only generated for an existing, active, email-verified user.
- Ineligible accounts receive the same generic success response: `If an eligible account exists, a password reset code has been sent.`
- A 30-second resend cooldown is applied.
- OTP expires after five minutes; challenge is configured for five attempts; OTP is stored as a hash.
- OTP verification checks the active challenge, increments attempts on incorrect OTP, checks the account is still active and email-verified, consumes the OTP, and issues a reset grant.
- Reset grant expires after ten minutes; only its hash is stored.
- Password reset repository performs a transaction: validates and locks the grant, updates password, consumes grant, revokes refresh sessions, invalidates remaining password-reset OTP challenges, then commits.

This is source inspection, not a live security test. Rate limiting at the HTTP/network layer and email-provider delivery behaviour were not verified by this archive review.

## 9. Configuration variable names observed

Auth service `src/config/env.ts` validates:
`PORT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `OTP_HASH_SECRET`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM`, `GOOGLE_CLIENT_ID`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

Docker Compose additionally references:
`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`, `AUTH_DB_USER`, `AUTH_DB_PASSWORD`, `NODE_ENV`, `MONGODB_URI`.

The exact current values are intentionally not documented.

## 10. Known gaps / items to verify next

- Git metadata was excluded from the upload. Current branch, branch list, working tree status, commit hashes, and merge history are unknown.
- `services/auth-service.zip` is a nested archive (about 24 MB) containing a `node_modules` tree and a separate older-looking auth-service snapshot. The active source appears to be `services/auth-service/`; compare before deleting the nested archive from the local repository.
- AI, booking, and messaging service folders contain no files in this snapshot.
- Root `README.md` is empty in the uploaded archive.
- No dependency installation or builds/tests were run during this documentation-only audit.
- The archive excludes `.env`, so deployment values and local secrets are not inspectable (and should remain private).
- Email-change endpoints/implementation are not present in the auth routes inspected in this snapshot.


## 11. Latest project status — 2026-11-30

The earlier sections describe the 2026-11-17 uploaded archive and remain historical evidence, not a live inventory of the current repository. This section records the latest user-provided Git output.

### Git state

- Current branch: `week-2`, tracking `origin/week-2`.
- HEAD: `3d874fa` — `Merge branch 'feature/property-schema-improvements' into week-2`.
- Recent commits:
  - `daae3f5` — property schema and validation improvements.
  - `90ab3f0` — preserve property selections when creating drafts.
  - `5c5bcc8` — property management and host workflows.
- No modified/staged tracked files were reported by `git status --short --branch`.
- Untracked files: `property-schema-backend.txt` and `property-workflow-files.txt`. Preserve both.

### Feature status from project history

Prior project context records authentication and user account workflows, host application submission and admin review, Host Account creation/host-role assignment, host property management, admin property review, and public published-property browsing/search. Recent Git history confirms the schema/validation improvements and draft-selection fix were merged into `week-2`.

The current source tree was not included in the documentation bundle. Therefore the exact present state of Booking Service, Payment integration, APIs, migrations, and test coverage must be verified from the repository before implementation.

### Next target — guest booking and payment MVP

Planned end-to-end flow:
1. Guest selects dates and guest count on a published property.
2. Backend validates bookability and availability.
3. Booking Service persists a pending-payment booking in PostgreSQL.
4. Backend creates a Stripe Checkout Session in test mode.
5. Backend verifies Stripe webhook signatures and processes payment events idempotently.
6. Booking becomes confirmed only after verified payment success.
7. Guest sees booking confirmation/details.

### Technology direction

- REST through Nginx for the frontend and initial booking workflow.
- PostgreSQL for authoritative booking/payment records.
- gRPC selectively for internal service-to-service calls later; not for the browser/Nginx boundary.
- RabbitMQ when asynchronous event consumers are needed.
- Redis for concrete caching, rate-limiting, temporary-state, or coordination requirements, never as the authoritative booking/payment store.

### Snapshot generation

`docs/PROJECT_SNAPSHOT.md` is automatically generated by the repository script `scripts/update-project-reference.sh`. Do not manually edit it. After updating the manually maintained docs, run the script from anywhere inside the Git repository to regenerate the snapshot from the current branch, Git state, folder structure, and package manifests.

### Scope of this documentation update

This update records planning and the supplied Git state. It does not implement booking/payment, inspect current application source, or claim build/test success.
