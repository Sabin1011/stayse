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