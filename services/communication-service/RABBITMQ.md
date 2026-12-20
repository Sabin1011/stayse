# RabbitMQ in local development

## 1. Start the broker

Set separate random values for `RABBITMQ_ADMIN_PASSWORD` and `RABBITMQ_PASSWORD`
in the ignored root `.env`. Run `openssl rand -hex 32` for each value.
With the existing PostgreSQL and Redis settings, run from the workspace root

```sh
docker compose up -d --build communication-service
docker compose ps -a rabbitmq rabbitmq-setup communication-service
```

The broker stores its state in a named volume. The default admin account
and the `stayse` virtual host are initialized on first boot. Changing the
admin password in the environment alone does not update an existing volume.
The setup job uses the management API to configure the Communication user.
Exit code 0 is expected for this short-lived job.

## 2. Inspect routing

Open [RabbitMQ Management](http://localhost:15672) using `stayse_admin` and
`RABBITMQ_ADMIN_PASSWORD`. Select virtual host `stayse`. Under Exchanges,
open `stayse.events` and expand Bindings. Check Queues and Streams for
`communication.notifications` and `communication.emails`. Both bind
`booking.confirmed`. The application connects using AMQP on port 5672.
Host ports are loopback-only and can be changed with `RABBITMQ_PORT`
and `RABBITMQ_MANAGEMENT_PORT`.

The Communication service consumes `communication.emails`. Apply
`services/booking-service/database/migrations/003_confirmation_events.sql`
to the booking database before upgrading Booking. Set the shared
`INTERNAL_SERVICE_SECRET` and Auth's `MAIL_*` settings in the root .env.
Rebuild Auth, Communication, Properties and Booking and reload Nginx.

Every five seconds Booking and Properties forward pending events over
authenticated HTTP to Communication. The source clears its pending marker
after RabbitMQ confirms publication. Booking looks up the published listing
for the title and host. An unavailable listing leaves the event pending.
Only the original property approval triggers email. Host approval waits for
role assignment. Repeat APPROVE to recover an interrupted role assignment.

Auth resolves the recipient's verified address and sends plain text via SMTP.
The delivery table stores the account ID as recipient. A sent record suppresses
duplicates. A crash after SMTP acceptance and before commit can repeat an email.
Inspect communication.emails.dlq for failed events. Other email types have
no template yet and go to the dead-letter queue.

## 3. Follow one delivery

A publisher sends a persistent JSON envelope with a stable id, type and
payload. The type is the initial topic routing key. A publish resolves
after confirmation and rejects on a mandatory return. A confirmation
does not indicate that a consumer finished processing.

Each subscription receives up to ten unacknowledged deliveries. Success
acknowledges the message. Transient failures publish to the queue's own
retry exchange and wait for confirmation before acknowledging the original.
The retry queues expire messages after 5, 10 and 20 seconds respectively.
Their delivery exchange targets only the original queue. Invalid envelopes,
permanent failures and exhausted attempts go to that queue's DLQ.

Delivery can repeat after connection loss. Future handlers should record
the consumer name and event id in processed_events in the same transaction
as their local change. External side effects need their own deduplication.

## 4. Verify recovery

```sh
pnpm --filter communication-service test:rabbitmq
curl http://localhost/api/communication/health/ready
```

The API keeps serving database-backed requests during a broker outage.
Readiness reports broker unavailable and publishes reject until reconnection.
The optional command below restarts the local broker and interrupts all its
clients. It verifies pending delivery and consumer recovery on a single node.

```sh
RESTART_LOCAL_RABBITMQ=yes pnpm --filter communication-service test:rabbitmq
```
