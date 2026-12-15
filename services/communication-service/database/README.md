# Communication database

Set a unique `COMMUNICATION_DB_PASSWORD` in the root `.env` before first startup.
Use `openssl rand -hex 32` to generate one. Keep it out of Git.

From the workspace root, run `docker compose up -d --build communication-service`.
Compose waits for PostgreSQL, runs the temporary PostgreSQL client
`communication-db-setup`, then starts the API. The client uses the existing
cluster and works with an initialized volume. Never remove the data volume
If the cluster was initialized under a different administrator name, set
`COMMUNICATION_DB_ADMIN` in the root `.env`. It defaults to `POSTGRES_USER`
and uses `POSTGRES_PASSWORD`.
to apply a migration.

The administrator owns the schema. The service uses `communication_user` on
`stayse_communication` with data access to the application tables only.
Setup creates the password once. Changing the environment variable alone
does not rotate an existing login. Update the role password using psql's
interactive `\password communication_user` and recreate the service with
the matching secret.

For local development outside Docker set `DB_HOST=127.0.0.1`, `DB_PORT` to
the published PostgreSQL port, `DB_NAME=stayse_communication`,
`DB_USER=communication_user` and `DB_PASSWORD` to the same secret.

Add each new numbered SQL file to the version checks in `setup.sql`.
Run these commands with PostgreSQL running to reapply pending migrations
and check role permissions and constraints in a rolled-back transaction.

```sh
docker compose run --rm --no-deps communication-db-setup
docker compose run --rm --no-deps communication-db-setup psql -X -v ON_ERROR_STOP=1 -d stayse_communication -f /setup/check.sql
```
