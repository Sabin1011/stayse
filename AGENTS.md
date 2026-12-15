# Repository Guidelines

## Project Structure & Module Organization

Stayse is a TypeScript pnpm workspace. The React/Vite frontend lives in `apps/web`. Put feature pages and components in `src/features/<feature>/`, shared UI in `src/components/ui/`, and API calls in `src/services/api/` using the shared Axios instance. Frontend assets live in `src/assets/` and `public/`.

The Express APIs live in `services/auth-service`, `services/properties-service`, and `services/booking-service`. Keep business rules in `domain`, use cases and interfaces in `application`, adapters in `infrastructure`, and HTTP handlers in `presentation`. The local stack is defined in `docker-compose.yaml`, with gateway routes in `infrastructure/nginx/nginx.conf`.

## Build, Test, and Development Commands

Run these from the repository root.

- `pnpm install` installs workspace dependencies with the pinned pnpm version.
- `pnpm --filter web dev` starts Vite. Use `pnpm --filter web build` for the production build and `pnpm --filter web lint` for ESLint.
- `pnpm --filter auth-service dev` starts the auth API in watch mode. Substitute another service name as needed, or use `build` to compile it.
- Use `.env.example` to prepare a local `.env`. Run `docker compose config --quiet` to validate it and `docker compose up -d --build` to start the stack. Keep credentials out of Git.

## Coding Style & Naming Conventions

Use two-space indentation, double quotes, and semicolons in TypeScript. Name React component files in PascalCase, such as `LoginPage.tsx`, and backend modules in kebab-case with role suffixes, such as `get-current-user.use-case.ts`. Follow the service convention of `.js` extensions in relative ESM imports.

## Testing Guidelines

Colocate `*.test.ts` files with the implementation. Properties tests use Node’s test runner and strict assertions through `tsx`. Run `pnpm --filter properties-service test`. The current script references a missing test file. To run an existing test directly, use `pnpm --filter properties-service exec tsx --test src/domain/entities/property.entity.test.ts`. Use a dedicated MongoDB test instance for repository tests and set `MONGODB_TEST_URI`. The repository defines no coverage threshold.

## Commit & Pull Request Guidelines

Use short, imperative commit subjects with prefixes such as `feat:`, `fix:`, or `docs:`. Add a scope when helpful, as in `feat(properties): add listing validation`. In pull requests, summarize the change and verification, link related issues when available, and attach screenshots for visible UI changes.
