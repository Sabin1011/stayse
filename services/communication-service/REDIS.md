# Communication cache

Generate a password with `openssl rand -hex 32` and set `REDIS_PASSWORD` in
the ignored root `.env`. The default host port is 6379. Change `REDIS_PORT`
in that file if the port is busy. Compose uses `redis:6379` internally.

Run from the repository root with the communication database configured.

```sh
docker compose up -d --build communication-service
docker compose exec redis redis-cli --user communication ping
pnpm --filter communication-service test:redis
curl http://localhost/api/communication/health/ready
```

The integration test uses a unique key on loopback. The readiness response
reports the cache connection independently of PostgreSQL. During an outage
reads miss, writes and invalidations are skipped, and the client reconnects
automatically. A skipped invalidation can leave stale data until expiration.

Use short logical keys such as `unread:42`. The adapter adds `communication:`
and Redis restricts this login to that prefix. Assign each future service
a separate login, password and prefix. The current login supports cache
operations only. Socket.IO Pub/Sub will need separate permissions.

Pass a decoder such as a Zod schema to validate cached JSON. Supply a
positive TTL in seconds. For example, a future notification use case could
call `cache.getOrLoad(key, z.number().int().nonnegative(), 30, loadCount)`
and call `cache.invalidate(key)` after committing an update.

Redis evicts least recently used keys under memory pressure (128 MiB limit)
and starts empty after a restart. Store durable state in PostgreSQL.
