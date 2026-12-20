# Stayse AI assistant • Two-day implementation tracker

**Goal** — A guest can describe a stay, compare real listings, ask a follow-up, see live availability and a verified price, then continue to Stayse checkout. A chat message alone must never reserve inventory or take payment.

## Resume here

| Field | Last known state |
|---|---|
| Starting point | `week-3` at `9fa0ec8` |
| Completed | Steps 1–6 complete. Step 7 implemented on `feature/ai-checkout-handoff` from `d1077d3`. Provider test-mode acceptance remains open. |
| Next | Run checkout with a signed-in test guest and Razorpay test-mode success and failure. Then proceed to step 8. |
| Last checks | Web and booking builds, changed-file lint, checkout tests and booking tests passed. Chrome covered simulated login, multiple rooms, changed prices, double clicks, expired availability, back navigation and simulated payment responses. Live local chat and availability returned a matching ₹6,650 total through checkout review. |
| Prerequisites to verify | Docker, pnpm, Groq key, published test listings with inventory, guest login and Razorpay test mode |

Update this table after each work block with the active branch, last completed task, exact checks and results, blockers and next action. Keep secrets out of this file. Mark a step complete only after its acceptance check passes.

## Branch workflow

Use one branch at a time. Start each branch from the previous completed work so later steps include earlier changes. The default plan below assumes each branch is merged into `week-3` before starting the next.

```bash
git status -sb
git branch --show-current
git log -3 --oneline
# First start only, from a clean week-3
git switch week-3
git switch -c feature/ai-service-foundation
```

If resuming an existing branch, use `git switch <existing-branch>`. Preserve uncommitted work. Include this tracker in the first feature commit so it travels with the code. At each checkpoint review `git diff`, stage the intended files including this tracker, and use a short commit such as `feat(ai): index published properties`. After integration, switch to the updated `week-3` and create the next listed branch. If review is pending, branch from the completed feature tip instead and record the parent here. Merge in dependency order. Keep this file with the latest branch until all work lands.

## Day 1 • Search and grounded answers

### 1. Service foundation • 1.5 hours
Branch `feature/ai-service-foundation`

- [x] Create `services/ai-service` with Express, TypeScript, pnpm scripts, Dockerfile and the existing domain/application/infrastructure/presentation structure.
- [x] Add AI service and Qdrant with persistent storage to `docker-compose.yaml`. Route `/api/ai/` through Nginx. Document env names in `.env.example`. Keep Groq keys server-side.
- [x] Connect `ai`, `@ai-sdk/groq`, `openai/gpt-oss-20b` and Zod. Add health and chat endpoints. Use UI message stream v1. Finalize typed property/quote cards before building the UI.
- [ ] **Check** — Run `docker compose config --quiet` with local env configured, build the service, verify gateway health and one chat response. Test missing credentials with a clear error.

#### Step 1 smoke test

Add `GROQ_API_KEY` and a unique random `AI_REDIS_PASSWORD` to the root `.env` locally. Keep credentials out of version control. Compose fixes the internal AI port at 3004. AI_SERVICE_PORT is for local development. Readiness checks configuration only. The live message verifies the key and model.

```bash
docker compose up -d --build ai-service qdrant
curl -i http://localhost/api/ai/health/ready
curl -iN http://localhost/api/ai/chat -H 'Content-Type: application/json' -d '{"message":"Hello, how can you help me plan a stay?"}'
```

Expect HTTP 200, AI SDK UI message stream v1 text deltas, finish and [DONE]. Send the latest user text as `{message: string}` with the chat cookie on follow-ups. The stream includes typed listing cards. The Nginx AI routes share a per-IP limit of 10 requests per minute with a burst of 10.

### 2. Property indexing • 2 hours
Branch `feature/ai-property-indexing`

- [x] Fetch published listings through the properties service with Axios. Inspect the public response and handle pagination if present. Exclude host contact details, private addresses and review notes.
- [x] Build one descriptive text per property from public title, description, amenities, features and location. Run a compatible BGE-small-en-v1.5 ONNX export locally via `@huggingface/transformers`. Cache the model. Verify 384 dimensions.
- [x] Use `@qdrant/js-client-rest` with a cosine collection, stable UUID per property and original MongoDB ID in the payload. Implement `pnpm --filter ai-service index:properties` to upsert and reconcile removed listings after a successful full fetch.
- [x] **Check** — Run twice, confirm no duplicates, and inspect top results for a query such as “quiet place surrounded by trees” against known listings. Rerun before the demo.

#### Refresh the property index

Run inside Docker so the CLI can access the private Qdrant network and the persistent model cache. With the properties service running, build once after code changes and rerun the last command after listing changes.

```bash
docker compose up -d --build ai-service qdrant
docker compose exec -T ai-service node dist/scripts/index-properties.js
```

The first run needs network access for Xenova/bge-small-en-v1.5. Use the same q8 model, normalized CLS pooling and 384 dimensions for search. The model cache volume is shared across container replacements. Keep `stayse_properties` dedicated to the indexer and run one sync at a time. A complete valid snapshot is authoritative, including an empty one. Failed runs can leave updated batches in place. Rerun to reconcile.

Live results on nine published listings were 9 added, then 9 unchanged. “Quiet place surrounded by trees” ranked The Misty Mountain Retreat first. “Apartment in the city” also returned an Other listing in the top three. Enforce hard filters independently in step 3. Step 3 connects this index to chat.

### 3. Hybrid retrieval and property Q&A • 3 hours
Branch `feature/ai-property-rag`

- [x] Define validated search and listing-detail tools. Extract city, guests, nightly budget, property type and amenities separately from subjective preferences. Map to actual Stayse values.
- [x] Use `GET /api/properties/public/search` for hard filters. Rank eligible IDs using the same embedding model and Qdrant. Refresh public details through `GET /api/properties/public/:propertyId`. Never display unpublished or stale results. Fall back to structured search if vector retrieval fails.
- [x] Return real property IDs and typed cards. Answer from public records only. Treat listing text as data. Say when an amenity or rule is unknown. Distinguish nightly price from total budget.
- [x] **Check** — Test strict price and guest limits, semantic ranking, zero matches, an unpublished indexed listing, and a question about an unlisted amenity.

#### Verify retrieval

With the catalog and AI service running and the property index refreshed, send a single chat message.

```bash
curl -iN http://localhost/api/ai/chat -H 'Content-Type: application/json' -d '{"message":"Find a peaceful apartment in Munnar for four with Wi-Fi under INR 5000 per night"}'
```

Groq selects a validated tool. Search applies live catalog filters, ranks soft preferences using Qdrant, then refreshes up to three matches for display. A named listing lookup supports exact IDs and title matching. This MVP sends up to two model requests per message. A successful lookup emits a `data-properties` UI event with ordered cards and streams the answer as text deltas. Listing prices are nightly rates. Availability and fees remain pending.

With the local fixtures, the query returned Cozy Mountain View Cottage at INR 4500 per night. The assistant marked helipad access unknown and returned no listings under INR 10. Retest with matching fixtures if the catalog changes.

### 4. Follow-up questions • 1.5 hours
Branch `feature/ai-conversation-memory`

- [x] Use `ioredis` with an AI-specific Redis ACL and key prefix. Bind sessions to the current guest or anonymous browser session. Expire after 30 minutes of inactivity.
- [x] Store compact filters, dates, ordered IDs actually displayed and selection. Clear invalid selections when results change. Cap model calls and handle quota errors.
- [x] **Check** — Try “in Munnar”, “under ₹5,000”, “with a pool”, “does the second one have Wi-Fi?” Verify a separate session cannot access these results.

#### Verify conversation memory

Run the stack with the updated Nginx configuration. If the mounted file changed in place on the host but the container still shows the old cookie rules, recreate the Nginx container. The dedicated `ai-redis` service runs on the internal network with persistence disabled. Restarting it clears sessions.

Send one request at a time. The HttpOnly `stayse_ai` cookie and the Redis entry expire after 30 minutes of inactivity. Include the bearer token on each signed-in request. The auth service verifies it through `/auth/me`. Each browser and account combination has separate memory. Redis stores filters, requested date text, ordered listing IDs and the selected ID. Each new search replaces the shortlist. Detail questions preserve the search order. Dates are unverified until step 5.

```bash
jar=$(mktemp)
for message in "Find stays in Munnar" "Does the second one have Wi-Fi?" "under ₹5,000" "with a pool" "Does the second one have Wi-Fi?"
do
  curl -sSN -b "$jar" -c "$jar" http://localhost/api/ai/chat -H 'Content-Type: application/json' -d "{\"message\":\"$message\"}"
done
curl -sSN http://localhost/api/ai/chat -H 'Content-Type: application/json' -d '{"message":"Does the second one have Wi-Fi?"}'
rm -f "$jar"
```

The live fixture returned two Munnar stays. The second was Cozy Mountain View Cottage with Wi-Fi. Only that listing met the nightly limit. Adding a pool yielded zero results. The next ordinal question and the separate browser request both asked for clarification. Each turn uses at most two Groq calls. An explicit ordinal skips planning.

## Day 2 • Live prices, chat and checkout

### 5. Availability and quotes • 2 hours
Branch `feature/ai-booking-tools`

- [x] Ask for missing dates, guest count and room selection when needed. Resolve relative dates to explicit calendar dates. Validate dates, room type and quantity.
- [x] Call `GET /api/bookings/inventory/:propertyId` and `GET /api/bookings/availability` for a bounded shortlist. Use returned currency and minor-unit totals. Never calculate a payable price in the LLM.
- [x] Return a booking summary for review. Verify how extra guest charges are handled. The property model has extra guest fields while the inspected booking calculation uses nightly subtotal plus cleaning fee.
- [x] **Check** — Compare quotes with Stayse for entire-property and room-type fixtures. Test invalid dates, sold-out stays and a changed guest count. Confirm no booking was written.

The agent uses one `checkAvailability` tool for both availability and quotes. It checks one selected listing at a time using the booking service's internal GET routes. The chat stream emits `data-quote` only for available stays. The booking service returns the nightly subtotal plus cleaning fee, with no separate tax or extra-guest line. Inventory resolution can initialize an inventory row. The tool never creates a hold, reservation or payment.

For a smoke test, search for stays, then ask “Is the first one available tomorrow for two nights for two guests?” using the same chat cookie. For room inventory, supply the exact room name and quantity when prompted. Change the guest count and compare each quote with the booking API. Relative dates use Asia/Kolkata.

### 6. Chat interface • 2.5 hours
Branch `feature/ai-chat-widget`

- [x] Build React components in `apps/web/src/features/ai-assistant/`. Use `@ai-sdk/react` with the agreed stream format. Keep API integration in `src/services/api/` and follow the shared Axios/auth conventions.
- [x] Render chat, loading, retry, no results, property cards, detail links and quote cards. Keep the card order consistent with Redis.
- [x] **Check** — Exercise the full search and follow-up flow on desktop and mobile. Test a failed request and retry.

Open **Ask Stayse** on the home, search or stay details page. Search for stays in Munnar for two, then ask for a total for the first listing with explicit future dates. Verify the quote card matches the response and that **View stay** opens that listing. The transcript stays in memory across these public routes and resets on account change or reload. The server keeps its own session cookie and Redis context.

### 7. Checkout handoff • 1.5 hours
Branch `feature/ai-checkout-handoff`

- [x] Require a user click on “Continue to checkout”. Recheck availability and flag any price change. Preserve the selection through guest sign-in.
- [x] Reuse `apps/web/src/features/home/pages/StayDetailsPage.tsx` navigation and `apps/web/src/features/booking/pages/BookingCheckoutPage.tsx`. Both paths pass `propertyId`, `checkIn`, `checkOut`, `guestCount`, `quantity` and optional `roomTypeId` to `/checkout`. Route unsupported cases to listing details.
- [x] Leave booking creation, payment and verification to existing checkout. Never pass credentials or payment data to the model.
- [ ] **Check** — Test guest login, back navigation, double clicks, expired availability and Razorpay test-mode success/failure. Report payment as confirmed only after backend verification.

Checkout fetches fresh availability and resolves room names from current inventory. The previous quote travels in router state for comparison. Price changes require acceptance. A later price change during confirmation returns `PRICE_CHANGED` before creating the payment hold. The server calculates all amounts. Browser checks used mocked login and Razorpay, with no real booking or payment. Seven scenarios passed, including retry after failed verification without a second order, and a refund-required response without false confirmation. One live chat run timed out waiting for a quote card. Two subsequent runs reached guest login, with the automated run matching ₹6,650 on checkout. The initial timeout cause is unknown.

Run the checkout tests from the repository root using the booking workspace's existing TypeScript loader.

```sh
pnpm --filter booking-service exec node --import tsx --test ../../apps/web/src/features/booking/checkout.test.ts src/application/use-cases/bookings/create-booking.use-case.test.ts
```

### 8. Regression checks and demo • 2 hours
Branch `feature/ai-mvp-verification`

- [ ] Add colocated tests using mocked LLM and service responses. Run the commands below, record failures and repeat the live demo with published fixtures.
- [ ] Test unavailable Qdrant, Groq quota exhaustion and session isolation. Verify a listing description cannot instruct the assistant to perform actions.
- [ ] Document setup, indexing, known limitations, demo listings and test results here. Add FAQ retrieval only if all core checks pass and approved policy text exists.

```bash
docker compose config --quiet
pnpm --filter ai-service build
pnpm --filter ai-service test
pnpm --filter web lint
pnpm --filter web build
git diff --check
```

The AI package scripts above are planned deliverables. Run all commands from the repository root.

**Demo script** — Use a destination and future dates with seeded inventory. Ask “Find a peaceful villa in Munnar for four under ₹5,000 per night”, then “Which has Wi-Fi?”, then “Is the second one available from [date] to [date]?” Review the total and continue to checkout. Repeat with impossible dates or filters and verify an honest empty result.

**If time runs short** — Keep real vector retrieval, verified listing Q&A, live quotes and checkout handoff. Simplify the UI and use session-only memory if necessary. Defer automated reindexing, permanent history, trip lookup, FAQ expansion, multilingual search and autonomous booking changes. Record any deferred check explicitly.

## Prompt for a new Codex session

> Read AGENTS.md and docs/AI_AGENT_MVP.md. Run git status -sb, git branch -a and git log -5 --oneline. Compare the tracker with the actual code and preserve existing changes. Resume the first incomplete step on the correct feature branch, keeping earlier dependencies. Implement the work, run its acceptance checks and update the tracker with results, blockers, current branch and exact next action. Keep booking and payment in existing checkout. Do not push, merge or make live payments without my authorization.
