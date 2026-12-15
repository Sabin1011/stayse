# Stayse Change Log

## 2026-11-17 — Initial repository baseline audit

- Inspected uploaded `stayse-project.zip` (416 ZIP entries; 295 non-directory entries in the outer archive).
- Created the initial project reference documents in this docs bundle; no application source files were modified by the audit.
- Recorded the observed frontend, auth service, properties service, Docker Compose, Nginx, route, and password-recovery structures in `PROJECT_CONTEXT.md`.
- Flagged the nested `services/auth-service.zip` archive because it contains a large `node_modules` tree and should be compared with the active `services/auth-service/` directory before any cleanup.

## 2026-11-17 — Git baseline captured from local terminal

- Current branch: `feature/property-creation`.
- Current HEAD: `6326f99` (`merge: host admin frontend into property service`).
- `feature/property-creation` tracks `origin/feature/property-creation` in the supplied status output.
- Local `week-1/property-service` and current branch point to the same observed commit; the commit is also decorated with `origin/week-1/property-service`.
- Recorded 14 local branches and the eight most recent commits in `GIT_HISTORY.md`.
- Working tree is dirty: 13 modified tracked paths and numerous untracked files/directories were reported. No staged changes were shown.
- No source files were changed as part of capturing this Git snapshot. The user had extracted the reference documents into `~/stayse/docs/`.
- Important: preserve all listed modifications and untracked files. Do not switch branches, reset, clean, or overwrite files until the current work is reviewed.

## Change-recording convention

For each future completed workflow, add an entry with:
- Date
- Feature/workflow
- Files created
- Files modified
- Files renamed or deleted
- API/database/configuration changes
- Build/test commands and their actual outcomes
- Git branch and commit, when supplied or inspected

Do not mark a build or test as passing unless it was actually run and passed. For an incomplete workflow, record it as in progress rather than completed.

## 2026-11-24 — Forgot Password: Registered Email Validation

### Changes made

- Updated `services/auth-service/src/application/use-cases/request-password-reset-otp.use-case.ts`.
  - Added an explicit check for an unregistered email address.
  - Returns `USER_NOT_FOUND` when no user account exists.
  - Returns HTTP 404 through the error handler.
  - Preserved the existing generic response for inactive or unverified accounts.
  - Preserved the existing OTP generation and password-reset workflow.

- Updated `services/auth-service/src/presentation/http/middlewares/error-handler.ts`.
  - Added `USER_NOT_FOUND` to the not-found error mapping.
  - Maps the error to HTTP 404.

### API behaviour

| Scenario | Result |
|---|---|
| Email not registered | 404 — USER_NOT_FOUND |
| Registered email | 200 — Generic password-reset response |
| Inactive/unverified account | Existing generic response |

### Frontend

- Existing `authApi.ts` remains unchanged.
- Existing `ForgotPasswordPage.tsx` remains unchanged.
- The page already displays backend API errors and navigates to OTP verification only after a successful request.

### Verification

- Confirmed the unregistered-email response using the API.
- Confirmed the registered-email request returns the generic success response.
- Full OTP delivery and password-reset completion are not yet recorded as verified.
- Build result: Not recorded.
- Git commit: Not recorded.

## 2026-11-30 — Week 2 baseline and booking/payment priority

### Git state supplied from the local repository

- Current branch: `week-2`, tracking `origin/week-2`.
- HEAD: `3d874fa` — `Merge branch 'feature/property-schema-improvements' into week-2`.
- Recent commits:
  - `daae3f5` — `feat: improve property schema and validation`.
  - `90ab3f0` — `fix: preserve property selections when creating drafts`.
  - `5c5bcc8` — `feat: implement property management and host workflows`.
- `git status --short --branch` showed no modified or staged tracked files.
- Two untracked files were present: `property-schema-backend.txt` and `property-workflow-files.txt`. Preserve them.
- The user has an existing `scripts/update-project-reference.sh` script that regenerates `docs/PROJECT_SNAPSHOT.md`; keep using that script.

### Current completed-work summary

The recent Git history records the property schema/validation improvements and draft-selection preservation fix merged into `week-2`. Earlier project context records the auth/user workflows, host application and admin review, Host Account/role assignment, host property management, admin property review, and public property browsing/search workflows.

This is a documentation update based on project history and user-provided Git output. No application source was changed and no builds/tests were run for this update.

### Next priority — guest booking and payment MVP

Status: planned; current implementation must be inspected before assuming any service or endpoint exists.

Target workflow:
1. Guest selects check-in, check-out, and guest count for a published property.
2. Backend validates bookability and date availability.
3. Booking Service persists a pending-payment booking in PostgreSQL.
4. Backend creates a Stripe Checkout Session in test mode.
5. Backend verifies Stripe webhook signatures and processes events idempotently.
6. Booking is confirmed only after verified payment success.
7. Guest can view booking confirmation/details.

Keep the first scope focused. Defer coupons, automated refunds, host payouts, advanced reporting, RabbitMQ event fan-out, and Redis caching unless repository inspection shows an existing dependency that must be supported.

### Upcoming architecture direction

- Keep REST through Nginx for browser traffic and the initial booking/payment workflow.
- Use PostgreSQL as the authoritative store for booking/payment records.
- Keep application use cases independent of Express, database drivers, Stripe SDK types, and transport-specific clients.
- Introduce gRPC selectively for future internal service calls where typed RPC contracts provide value; do not migrate the browser/Nginx boundary.
- Introduce RabbitMQ when asynchronous consumers are needed (for example notifications/email after booking events).
- Introduce Redis for demonstrated cache, rate-limit, temporary-state, or coordination requirements; it is not the source of truth for bookings or payments.

### Verification

- No booking/payment implementation was performed in this documentation update.
- No build, test, or runtime verification was performed.
- No branch was created and no commit was made.
