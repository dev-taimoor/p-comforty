# Compliance Case Triage Workbench

A small MERN-style product slice for a Compliance Manager to review a reported incident,
triage it, understand whether it's ready to close, and close it only when the rules
allow — with a full audit trail. Built against `proposal.pdf` (Conforme, fictional
assessment).

## Setup

```bash
npm install
```

Single install at the repo root — `client` and `server` are npm workspaces.

## Run

Two dev servers, in separate terminals:

```bash
npm run dev:server   # http://localhost:4000
npm run dev:client   # http://localhost:5173 (Vite proxies /api -> :4000)
```

Open the client URL Vite prints. No seed data — the in-memory store starts empty;
use the "New case" button (visible when acting as ComplianceManager) to create one.

There is no real login. A role switcher in the top-right header lets you act as
`ComplianceManager`, `Auditor`, or `Viewer` — this sets an `x-user-role` header the
server trusts (see **Authorization** below for why that's fine here and would not be
fine in production).

## Tests

```bash
npm run test:server   # 55 tests: domain, application, infrastructure, API (Vitest)
npm run test:client   # component tests (Vitest)
```

Backend tests are the ones worth reading if you want to see the business rules
exercised directly — `server/tests/domain/ClosurePolicy.test.ts` and
`server/tests/domain/Case.test.ts` in particular.

## Architecture

Clean Architecture, dependency-inverted: `domain` → `application` → `infrastructure` /
`api`, arrows point inward only, verified with no violations during the Phase 16
refactor pass. Full rationale in [`ARCHITECTURE.md`](./ARCHITECTURE.md) (backend) and
[`FRONTEND_ARCHITECTURE.md`](./FRONTEND_ARCHITECTURE.md) (client).

- **Domain** (`server/src/domain`) — pure TypeScript, zero framework imports. `Case`
  (aggregate root), `TriageDecision`/`AuditEntry` (frozen value objects), `ClosurePolicy`
  (composable closure rules), `PermissionService` (role → capability table).
- **Application** (`server/src/application`) — `CaseService`, `TriageService`,
  `ClosureService`, `CaseQueryService`, `AuditService`. Orchestration only: authorize,
  delegate to the domain, persist, audit, return a DTO. No business rules live here.
- **Infrastructure** (`server/src/infrastructure`) — `InMemoryCaseRepository`,
  `InMemoryAuditRepository`. Store snapshots, not live entities, so a caller mutating a
  returned `Case` can never corrupt what's stored.
- **API** (`server/src/api`) — Express routes, Zod validators, thin controllers,
  middleware (`attachUser`, `requireRole`, `errorHandler`, `requestLogger`).
- **Client** (`client/src`) — React + Vite + Tailwind + shadcn-style primitives +
  React Query + React Hook Form + Zod. Three routes: Dashboard, Case List, Case Detail
  (which composes Decision Panel / Closure Assistant / Timeline / Audit Log as tabs,
  not separate pages).

## Folder structure

```
server/src/
  domain/          Case, value objects, ClosurePolicy + rules, PermissionService, errors
  application/     services, DTOs, mappers, repository port interfaces
  infrastructure/  in-memory repository implementations, logging
  api/             routes, controllers, validators, middleware
  config/          composition root (container.ts)
server/tests/      domain / application / infrastructure / api test suites

client/src/
  features/        dashboard, case-list, case-detail, auth (one folder per page-family)
  components/ui/   shadcn-style primitives (button, card, select, ...)
  components/shared/ StatusBadge, RiskBadge, BlockerList, FormControls, ErrorBoundary
  hooks/           React Query hooks (queries + mutations)
  api/             hand-mirrored DTOs, httpClient, casesApi
  validation/      client-side Zod schemas (UX mirror of server validators)
```

## Business rules

Live in exactly one place: `server/src/domain/rules/` (`ClosurePolicy` + one file per
rule) and `server/src/domain/case/RiskLevel.ts` (risk calculation). Never in
controllers, never in React — enforced by design and by a Phase 16 audit that found
zero violations.

- **Risk level** is computed, not chosen: `calculateRiskLevel({ hasInjury, hazardPresent,
  isRepeatIncident })` — a pure function, exhaustively tested (8 input combinations).
- **Closure rules**, each a standalone, independently testable class:
  - `MustBeTriagedRule` — case must have moved past `Reported`.
  - `HighRiskRequiresReviewNoteRule` — High/Critical risk needs a review note.
  - `InvestigationRequiresOutcomeRule` — if flagged, needs a recorded outcome.
  - `CorrectiveActionMustNotBeOpenRule` — if flagged, status can't still be `Open`.
- `ClosurePolicy.evaluate(case)` runs all four, returns `{ canClose, blockers: string[] }`
  — the *same* result powers both the server's enforcement (`Case.close()` throws
  `ClosureBlockedError` if blocked) and the client's "why is this blocked" helper. One
  source of truth; the two can't drift apart.
- A closed case is immutable: every mutation method on `Case` calls
  `assertNotClosed()` first.

## Authorization

Three roles: `ComplianceManager`, `Auditor`, `Viewer`. Only `ComplianceManager` can
create/triage/close/record investigation or corrective-action outcomes; the other two
are read-only (identical, empty permission set — the proposal only distinguishes them
by read-access semantics).

Enforced twice, deliberately (defense in depth):
1. **Route middleware** (`requireRole('ComplianceManager')`) — cheap, fails fast.
2. **Service layer** (`PermissionService.assertCan(role, action)`) — unconditional.
   Every `TriageService`/`ClosureService`/`CaseService` method calls this before doing
   anything. A routing mistake, a middleware bug, or a future non-HTTP caller (a queue
   worker, a script) still can't bypass real authorization, because the service never
   trusts its caller.

**Identity is fake, on purpose.** There is no login — a client declares its role via
an `x-user-role` header (see `client/src/features/auth/useAuth.ts` and
`server/src/api/middleware/auth.ts`). This is the documented, intentional scope for
this assessment. Swapping in real authentication touches exactly one function
(`attachUser`); `PermissionService`, `ClosurePolicy`, and every service are unaffected.

## Trade-offs

Full log with context in [`decisions.md`](./decisions.md). Highlights:

- **DTOs and validation schemas are hand-mirrored** between `client/src/api/types.ts`
  / `client/src/validation/caseSchemas.ts` and their server counterparts, instead of a
  shared package. Making `shared/` a real npm workspace package is legitimate work,
  just not earned at this scope — logged with the real fix path spelled out.
- **No optimistic updates.** Every mutation returns a server-computed
  `closureEvaluation`; guessing it client-side would either go stale before the
  refetch resolves or require re-implementing `ClosurePolicy` in JavaScript.
- **The client never enforces "review note required for high risk"** even though the
  UI labels it that way — that rule belongs to `HighRiskRequiresReviewNoteRule` on the
  server only. Encoding it in the client Zod schema would be the client re-deriving a
  business rule.

## What was skipped

- Real authentication (explicitly out of scope for this assessment).
- A shared `client`/`server` types package (see trade-offs above).
- Seed/demo data on server start — the store is empty on boot; deliberate, so every
  demo run starts from a known state.
- Pagination/filtering on the case list (small, fixed dataset at this scope).
- Toast notifications — success is shown via the UI actually changing state, not a
  popup library.

## What I'd improve with more time

- Real Mongo repository implementations behind the existing `CaseRepository`/
  `AuditRepository` interfaces — `Case.toSnapshot()`/`fromSnapshot()` were built as
  the exact seam for this.
- Turn `shared/` into a real workspace package, single source of truth for DTOs.
- Real auth behind `attachUser`.
- OpenAPI/Swagger UI actually served (the `@openapi` JSDoc comments on every route are
  already there, `swagger-ui-express` just isn't wired up).

## AI usage

Built with Claude Code (Sonnet 5), phase by phase, each phase explained before
implementation, then verified against the actual running system (typecheck + full
test suite + live browser automation), not just accepted on green checkmarks.

**Where it helped:** generating consistent, boilerplate-heavy code fast and uniformly
— the shadcn-style UI primitive set, the RHF+Zod wiring across five forms, the
repetitive-but-necessary DTO/mapper layer.

**Where it was weak or risky, concretely:**
- Introduced a real bug (`requestLogger` reading `req.path` inside a `res.on('finish',
  ...)` callback, after Express had already rewritten `req.url` during nested-router
  dispatch) that only surfaced by reading test stdout output, not by code review.
- While building the close-case form, it started to add client-side enforcement of
  "review note required for high-risk cases" — which would have quietly duplicated a
  server-only business rule into React, violating a constraint set several phases
  earlier. Caught before committing, documented in `decisions.md` rather than silently
  fixed.

**How AI-generated code was validated:** every phase ended in typecheck (both
workspaces) + the full test suite + a live pass — actually running both dev servers
and driving the real flow through a browser (create → triage → close, role switching,
mobile viewport), not just `curl`. Two real bugs were caught this way that a
typecheck or unit test alone would have missed (the health-endpoint auth bug, the
request-path logging bug above).

**How a team should use this responsibly:** treat AI output as a fast first draft, not
an architectural authority — a human still needs to know *why* a boundary exists (e.g.
why `Case` never calls `PermissionService` itself) well enough to catch the model
quietly crossing it. Verify against the running system, not the diff. Keep a decisions
log so trade-offs are traceable later instead of reconstructed from memory.

## Known limitations

- In-memory storage: data does not survive a server restart, and doesn't work across
  multiple instances.
- `x-user-role` is self-declared — anyone can claim any role (see **Authorization**).
- No pagination on the case list; fine for a small demo dataset, would need one before
  real usage at volume.
- Client and server keep independently-maintained copies of DTO/validation shapes
  (see trade-offs) — a schema change on one side requires a matching manual edit on
  the other.
