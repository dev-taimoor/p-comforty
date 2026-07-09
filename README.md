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
npm run test:server   # domain, application, infrastructure, API suites (Vitest)
npm run test:client   # component tests (Vitest)
```

Backend tests are the ones worth reading if you want to see the business rules
exercised directly — `server/tests/domain/ClosurePolicy.test.ts` and
`server/tests/domain/Case.test.ts` in particular.

---

## Product / Technical Notes

### What I optimised for

Given the time constraint, I prioritized clean architecture, maintainability, and
correctness over feature completeness. Key areas of focus:

- **Business rules in the domain layer** rather than the UI, so they stay testable and
  are enforced consistently regardless of which client calls the API.
- **Separation of concerns** using controllers, services, repositories, DTOs, and
  mappers — clear responsibilities, low coupling.
- **Type safety** across frontend and backend, via TypeScript and Zod validation.
- **Meaningful automated tests** covering critical business rules rather than chasing
  high coverage for its own sake.
- **A modern, responsive UI** with clear visual feedback, accessibility, and a workflow
  suited to a compliance application.
- **Scalability** by abstracting persistence behind a repository interface
  (`CaseRepository`, `AuditRepository`), so the in-memory implementation can be swapped
  for MongoDB with minimal changes elsewhere.

### What I deliberately skipped

To stay within scope, features that would add significant infrastructure complexity
without improving the assessment objectives were intentionally left out:

- Authentication (JWT/OAuth)
- A persistent database (in-memory repository used instead, as permitted)
- User management
- File attachments
- Notifications
- Pagination and advanced filtering
- Real-time updates (WebSockets/SSE)
- Audit history persistence beyond the application's lifecycle

These are appropriate for a production system but were excluded here to focus on
business logic, architecture, testing, and engineering judgement.

### Where business rules live

All business rules live in the backend domain/service layer, in exactly one place:
`server/src/domain/rules/` (`ClosurePolicy` + the closure rule classes) and
`server/src/domain/case/RiskLevel.ts` (risk calculation). The UI only displays current
state and available actions — never re-implements a rule.

Examples of backend-enforced rules:

- A case cannot be closed before triage (`MustBeTriagedRule`).
- High or Critical risk cases require a review note before closure
  (`HighRiskRequiresReviewNoteRule`).
- Cases flagged as requiring investigation cannot close until an investigation outcome
  is recorded (`InvestigationRequiresOutcomeRule`).
- Cases flagged as requiring corrective action cannot close while that action is still
  `Open` (`CorrectiveActionMustNotBeOpenRule`).
- Closed cases become immutable — every mutation method on `Case` calls
  `assertNotClosed()` first.
- Permission checks run before any state-changing operation.

This keeps business rules consistent regardless of which client consumes the API.

### How permissions are enforced

Defense in depth, enforced twice, deliberately:

1. **Route middleware** (`requireRole('ComplianceManager')`) — cheap, fails fast.
2. **Service layer** (`PermissionService.assertCan(role, action)`) — unconditional.
   Every `TriageService`/`ClosureService`/`CaseService` method calls this before doing
   anything, so a routing mistake, a middleware bug, or a future non-HTTP caller (a
   queue worker, a script) still can't bypass real authorization.

Current roles:

- **ComplianceManager** — full access (create/triage/close/record investigation and
  corrective-action outcomes).
- **Auditor** — read-only.
- **Viewer** — read-only.

`Auditor` and `Viewer` currently have identical (empty) permission sets — the proposal
only distinguishes them by intent/semantics, not by capability, so only
`ComplianceManager` can perform any state-changing operation.

### How closure rules are enforced

Closure logic is centralized in a dedicated `ClosurePolicy` in the domain layer,
composed from independently testable rule classes. Instead of scattering conditionals
through controllers or UI components, every closure attempt passes through the policy
engine, which evaluates all required conditions and returns either:

- ready to close, or
- a list of blocking reasons explaining why closure isn't permitted.

`ClosurePolicy.evaluate(case)` returns `{ canClose, blockers: string[] }` — the *same*
result powers both the server's enforcement (`Case.close()` throws
`ClosureBlockedError` if blocked) and the client's "why is this blocked" helper. One
source of truth; the two can't drift apart.

This keeps business rules centralized, reusable, easily testable, and independent of
the presentation layer. The frontend uses the result to explain the block to the user;
the backend remains the ultimate source of truth.

### Trade-offs

Full log with context in [`decisions.md`](./decisions.md). Highlights:

- **DTOs and validation schemas are hand-mirrored** between `client/src/api/types.ts` /
  `client/src/validation/caseSchemas.ts` and their server counterparts, instead of a
  shared package. Making `shared/` a real npm workspace package is legitimate work,
  just not earned at this scope — logged with the real fix path spelled out.
- **No optimistic updates.** Every mutation returns a server-computed
  `closureEvaluation`; guessing it client-side would either go stale before the
  refetch resolves or require re-implementing `ClosurePolicy` in JavaScript.
- **No seed/demo data on server start** — the store is empty on boot, so every demo run
  starts from a known state.
- **No toast notifications** — success is shown via the UI actually changing state, not
  a popup library.

### What I would improve with more time

If this were developed as a production application, I would extend it with:

- MongoDB persistence — `Case.toSnapshot()`/`fromSnapshot()` were built as the exact
  seam for this, behind the existing `CaseRepository`/`AuditRepository` interfaces.
- Authentication and identity management (JWT/OAuth) behind `attachUser` — the only
  function that would need to change.
- Fine-grained role and permission management.
- Optimistic concurrency/versioning to prevent conflicting updates.
- Real-time updates using WebSockets or Server-Sent Events.
- Background notifications for pending reviews.
- Pagination, searching, and advanced filtering on the case list.
- API documentation via OpenAPI/Swagger actually served (the `@openapi` JSDoc comments
  on every route are already there — `swagger-ui-express` just isn't wired up).
- A real `shared/` workspace package, as the single source of truth for DTOs.
- Structured logging, monitoring, and distributed tracing.
- Docker support and CI/CD automation.
- Higher test coverage, including end-to-end testing.

The architecture was intentionally designed so these could be added without major
refactoring.

---

## AI Usage

### AI tools used

- **Claude Code** for implementation, code generation, refactoring, and architectural
  discussion — built phase by phase, each phase explained before implementation, then
  verified against the actual running system.
- **ChatGPT** for architectural planning, reviewing design decisions, validating
  trade-offs, interview preparation, and refining documentation.

### What they helped with

- Initial project scaffolding.
- Generating repetitive boilerplate — the shadcn-style UI primitive set, the RHF+Zod
  wiring across the forms, the DTO/mapper layer.
- Suggesting component and folder organization.
- Generating initial unit test structures.
- Refactoring code for readability and maintainability.
- Reviewing architecture and identifying potential improvements.
- Producing documentation and interview preparation material.

AI was used as a productivity tool, not a replacement for engineering judgement.

### Where AI was useful

AI significantly accelerated repetitive boilerplate — API endpoints, DTOs, mapper
functions, and initial test scaffolding — leaving more time for business rules,
architecture, testing strategy, and code quality.

### Where AI was weak, risky, or wrong

Concrete cases caught during this project:

- While building the close-case form, it started to add client-side enforcement of
  "review note required for high-risk cases" — quietly duplicating a server-only
  business rule into React, which would have violated the "business rules live only in
  the domain layer" constraint. Caught before committing; not silently fixed, logged in
  `decisions.md`. This is one instance of a general pattern — AI tends to optimize for
  the quickest working implementation, which often means reaching for logic in
  controllers or components instead of the domain/service layer.
- It introduced a real bug in `requestLogger` — reading `req.path` inside a
  `res.on('finish', ...)` callback, after Express had already rewritten `req.url`
  during nested-router dispatch. This only surfaced by reading test stdout output, not
  by code review alone.
- Corrective action was not working on UI, manual testing found that issue.
- A few UI bugs were there.
- Over engineered a few files, so optimized and remove the extra files.

### How AI-generated code was validated

AI-generated code was never assumed correct. Every phase ended in:

- Manual code review.
- TypeScript type checking (both workspaces).
- The full automated test suite.
- Verifying business rules against the actual project requirements.
- A live pass — running both dev servers and driving the real flow through a browser
  (create → triage → close, role switching, mobile viewport), not just `curl`.

Two real bugs were caught only by the live browser pass, not by typecheck or unit
tests alone: a health-endpoint auth bug and the `requestLogger` path bug above. Every
AI-generated change was treated as a draft requiring engineering review.

### Responsible use of AI

AI should augment engineering, not replace it. A responsible workflow means:

- Using AI to accelerate repetitive implementation tasks.
- Keeping architectural decisions and business logic under human ownership — a human
  still needs to know *why* a boundary exists (e.g. why `Case` never calls
  `PermissionService` itself) well enough to catch the model quietly crossing it.
- Reviewing all generated code before accepting it.
- Validating functionality through testing and manual verification, against the
  running system, not just the diff.
- Understanding every line before committing it.
- Keeping a decisions log, so trade-offs are traceable later instead of reconstructed
  from memory.

AI is most effective as a collaborative development assistant; accountability for
design, correctness, security, and maintainability stays with the engineer.

---

## Known limitations

- In-memory storage: data does not survive a server restart, and doesn't work across
  multiple instances.
- `x-user-role` is self-declared — anyone can claim any role (see **Authorization**).
- No pagination on the case list; fine for a small demo dataset, would need one before
  real usage at volume.
- Client and server keep independently-maintained copies of DTO/validation shapes
  (see trade-offs) — a schema change on one side requires a matching manual edit on
  the other.
