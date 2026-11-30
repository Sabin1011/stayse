# Stayse Git History and Branch Register

## Local Git snapshot — 2026-11-17

Source: user-provided terminal output from `~/stayse`.

### Current checkout

- Current branch: `feature/property-creation`
- Upstream shown by `git status`: `origin/feature/property-creation`
- HEAD: `6326f99`
- HEAD subject: `merge: host admin frontend into property service`
- HEAD is also decorated with `origin/week-1/property-service` and local `week-1/property-service`.
- The current branch and `week-1/property-service` point to the same observed commit (`6326f99`).
- The working tree is **not clean**. The supplied status output shows modified tracked files and untracked files/directories. It shows no staged changes (all tracked modifications have a blank index column followed by `M`).

### Local branches observed

| Branch | Notes |
|---|---|
| `feature/admin-host-review` | Local branch observed |
| `feature/auth-db-pool` | Local branch observed |
| `feature/auth-registration` | Local branch observed |
| `feature/home-page` | Local branch observed |
| `feature/host-admin-frontend` | Local branch observed; HEAD history shows `f1ba2d6` |
| `feature/host-application` | Local branch observed |
| `feature/host-application-frontend` | Local branch observed; history decorates `274d304` |
| `feature/profile-image` | Local branch observed; history shows `96f7644` |
| `feature/property-creation` | **Current branch**; HEAD `6326f99` |
| `feature/user-profile` | Local branch observed; history shows `ec44c44` |
| `feature/user-profile-frontend` | Local branch observed; history shows `e1d2eb1` |
| `main` | Local branch observed |
| `week-1/auth-service` | Local branch observed; history decorates `274d304` |
| `week-1/property-service` | Local branch observed; same HEAD commit as current branch (`6326f99`) |

The branch listing above is the output of `git branch --list`; it is not a complete remote-branch inventory.

### Recent commits observed

| Commit | Decorations shown | Subject |
|---|---|---|
| `6326f99` | `HEAD -> feature/property-creation`, `origin/week-1/property-service`, `origin/feature/property-creation`, `week-1/property-service` | `merge: host admin frontend into property service` |
| `f1ba2d6` | `origin/feature/host-admin-frontend`, `feature/host-admin-frontend` | `feat: implement host admin frontend` |
| `0961ca7` | `origin/feature/admin-host-review`, `feature/admin-host-review` | `feat(properties): implement host application admin review` |
| `af4364c` | — | `chore: configure property document storage and multer` |
| `274d304` | `origin/week-1/auth-service`, `origin/feature/host-application-frontend`, `week-1/auth-service`, `feature/host-application-frontend` | `feat: implement host application submission and document upload` |
| `e1d2eb1` | `origin/feature/user-profile-frontend`, `feature/user-profile-frontend` | `feat(web): implement user profile management` |
| `96f7644` | `origin/feature/profile-image`, `feature/profile-image` | `feat(auth): implement profile image upload` |
| `ec44c44` | `origin/feature/user-profile`, `feature/user-profile` | `feat(auth): implement user profile update` |

### Working tree snapshot

The user-provided `git status --short --branch` output reported these modified tracked paths:

- `apps/web/src/app/router/router.tsx`
- `apps/web/src/features/admin/layout/AdminLayout.tsx`
- `apps/web/src/features/auth/pages/ForgotPasswordPage.tsx`
- `apps/web/src/features/home/components/PropertyCard.tsx`
- `apps/web/src/features/home/pages/HomePage.tsx`
- `apps/web/src/features/host/layout/HostLayout.tsx`
- `apps/web/src/features/profile/pages/ProfilePage.tsx`
- `apps/web/src/services/api/adminHostApplicationApi.ts`
- `infrastructure/nginx/nginx.conf`
- `services/properties-service/.env.example`
- `services/properties-service/src/app.ts`
- `services/properties-service/src/infrastructure/di/container.ts`
- `services/properties-service/src/presentation/middleware/error-handler.middleware.ts`

It reported these untracked paths:

- `apps/web/src/app/router/GuestRoute.tsx`
- `apps/web/src/components/PropertyCard.tsx`
- `apps/web/src/features/admin/pages/AdminPropertiesPage.tsx`
- `apps/web/src/features/admin/pages/AdminPropertyDetailsPage.tsx`
- `apps/web/src/features/home/pages/StayDetailsPage.tsx`
- `apps/web/src/features/host/components/`
- `apps/web/src/features/host/pages/HostPropertiesPage.tsx`
- `apps/web/src/features/host/pages/HostPropertyFormPage.tsx`
- `apps/web/src/features/host/types/`
- `apps/web/src/features/host/validation/`
- `apps/web/src/features/profile/pages/ChangePasswordPage.tsx`
- `apps/web/src/services/api/adminPropertyApi.ts`
- `apps/web/src/services/api/propertyApi.ts`
- `services/properties-service/src/application/dto/create-property.dto.ts`
- `services/properties-service/src/application/interfaces/image-storage.interface.ts`
- `services/properties-service/src/application/interfaces/property.repository.ts`
- `services/properties-service/src/application/use-cases/admin/get-admin-property-by-id.use-case.ts`
- `services/properties-service/src/application/use-cases/admin/get-pending-properties.use-case.ts`
- `services/properties-service/src/application/use-cases/admin/review-property.use-case.ts`
- `services/properties-service/src/application/use-cases/host/`
- `services/properties-service/src/application/use-cases/public/`
- `services/properties-service/src/domain/entities/property.entity.ts`
- `services/properties-service/src/domain/enums/property-status.enum.ts`
- `services/properties-service/src/domain/errors/property.error.ts`
- `services/properties-service/src/infrastructure/database/mongodb/models/property.model.ts`
- `services/properties-service/src/infrastructure/mappers/property.mapper.ts`
- `services/properties-service/src/infrastructure/repositories/mongo-property.repository.ts`
- `services/properties-service/src/infrastructure/storage/cloudinary-image-storage.ts`
- `services/properties-service/src/presentation/controllers/admin-property.controller.ts`
- `services/properties-service/src/presentation/controllers/property-image.controller.ts`
- `services/properties-service/src/presentation/controllers/property.controller.ts`
- `services/properties-service/src/presentation/controllers/public-property.controller.ts`
- `services/properties-service/src/presentation/middleware/authorize-host.middleware.ts`
- `services/properties-service/src/presentation/middleware/upload-property-image.middleware.ts`
- `services/properties-service/src/presentation/routes/admin-property.routes.ts`
- `services/properties-service/src/presentation/routes/property.routes.ts`
- `services/properties-service/src/presentation/routes/public-property.routes.ts`
- `services/properties-service/src/presentation/utils/`
- `services/properties-service/src/presentation/validators/property.validator.ts`
- `docs/`

Note: Git reports directories for some untracked entries. Their individual contents were not enumerated by the pasted status output.

### Safety rules for future work

- Do not run `git checkout`, `git switch`, `git reset`, `git clean`, or destructive cleanup while the working tree is dirty without first reviewing and preserving the user's work.
- Do not assume untracked files are disposable; they may contain active feature work.
- Before committing, inspect `git diff`, `git diff --cached`, and `git status`.
- Update this file when a branch changes or a commit is created/merged.
- Ask for a fresh Git snapshot when the user says the local branch or working tree has changed and no current evidence is available.

## Branch register updates

Add new branches with their purpose, upstream, current commit and status when known.

## Commit log updates

| Date | Branch | Commit | Summary | Related workflow |
|---|---|---|---|---|
| 2026-11-17 | `feature/property-creation` | `6326f99` | Merge: host admin frontend into property service | Property creation / host-admin integration baseline |


## Local Git snapshot — 2026-11-30

Source: user-provided terminal output from `~/stayse`.

### Current checkout

- Current branch: `week-2`.
- Upstream: `origin/week-2`.
- HEAD: `3d874fa`.
- HEAD subject: `Merge branch 'feature/property-schema-improvements' into week-2`.
- `git status --short --branch` showed `## week-2...origin/week-2` and two untracked files. No modified or staged tracked files were shown.

### Recent commits observed

| Commit | Decorations shown | Subject |
|---|---|---|
| `3d874fa` | `HEAD -> week-2`, `origin/week-2` | Merge branch `feature/property-schema-improvements` into `week-2` |
| `daae3f5` | `origin/feature/property-schema-improvements`, `feature/property-schema-improvements` | `feat: improve property schema and validation` |
| `90ab3f0` | — | `fix: preserve property selections when creating drafts` |
| `5c5bcc8` | `origin/feature/property-creation`, `feature/property-creation` | `feat: implement property management and host workflows` |
| `6326f99` | `origin/week-1/property-service`, `week-1/property-service` | `merge: host admin frontend into property service` |

Only the five commits in the supplied `git log -5 --oneline --decorate` output are recorded. This is not a complete branch inventory.

### Working tree at this snapshot

Untracked files:
- `property-schema-backend.txt`
- `property-workflow-files.txt`

No modified or staged tracked files were reported. The contents of the two untracked files were not included in the Git output; preserve them.

### Branch register update

| Branch | Status |
|---|---|
| `week-2` | Current branch; tracks `origin/week-2`; HEAD `3d874fa` |
| `feature/property-schema-improvements` | Appears in recent commit decorations; HEAD `daae3f5` |
| `feature/property-creation` | Recent history shows `5c5bcc8`; not established as current |
| `week-1/property-service` | Recent history shows `6326f99`; not established as current |

This is not a complete local or remote branch listing. Use `git branch -avv` when a full inventory is needed.

### Safety and continuity

- Preserve `property-schema-backend.txt` and `property-workflow-files.txt`.
- Re-check the current working tree before editing or branching.
- Do not reset, clean, or overwrite user changes.
- Update this file when a branch changes or a commit is created/merged.
