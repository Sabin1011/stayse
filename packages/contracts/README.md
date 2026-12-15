# Stayse service contracts

Run `pnpm --filter @stayse/contracts build` after installing dependencies or
editing protobuf files. This runs local Buf and ts-proto, then compiles the
schemas, generated gRPC definitions and declarations. Run
`pnpm --filter @stayse/contracts test` to check the wire formats.
Generated files are ignored. Edit the source definitions under src/proto.

## Events

Import `eventSchema`, `EventMessage`, `EventPayload` and `routingKeys` from
`@stayse/contracts`. The type is the initial RabbitMQ routing key. Keep the
same event id, correlation id and occurrence time through retries. Use a
unique event id per business event and the same correlation id for events
from one operation. The v1 envelope requires all six fields.

```ts
import { eventSchema } from "@stayse/contracts";

const event = eventSchema.parse({
  id: "event-101",
  type: "user.registered",
  version: 1,
  occurredAt: "2026-12-15T08:00:00Z",
  correlationId: "request-456",
  payload: { userId: "user-10" },
});
```

Only declared fields survive parsing. Unknown types, unsupported versions
and missing fields fail validation. The Communication consumer dead-letters
invalid messages, including older unversioned test envelopes. Add support
for new versions to readers before upgrading publishers.

## RPCs

Import generated clients, service definitions and message types from
`@stayse/contracts/rpc/auth`, `@stayse/contracts/rpc/properties` or
`@stayse/contracts/rpc/booking`. These definitions do not start servers.
Preserve field numbers and reserve deleted numbers in future revisions.

Use calendar dates for stays and integer currency minor units for amounts.
The Properties gRPC adapter must convert existing major-unit HTTP prices
once at the boundary. Keep values within JavaScript's safe integer range.
