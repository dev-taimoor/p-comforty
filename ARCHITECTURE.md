# Compliance Case Triage Workbench — Architecture

Status: proposed, awaiting approval. No implementation yet.

## 0. Product framing

Domain: Compliance Manager reviews an incident case, records a triage decision,
sees whether case can close, and closes it only when domain rules allow. Full
audit trail required (regulated industry — must "prove later right process was
followed").

Core tension driving every decision below: this is a **rules-heavy, audit-heavy**
domain, not a CRUD form. The interesting engineering problem is #9 (closure rule
engine) and #10 (authorization) — everything else exists to support those
correctly and testably. Optimizing for: rules live in one place, are
independently testable, and are impossible to bypass from the API layer.

Timebox reality: 3-4 hrs. Architecture below is right-sized for that — layered
enough to show judgement, not so elaborate it can't be built in time. Explicit
cut lines marked "MVP cut" throughout.

---

## 1. Folder Structure

```
/
├── server/
│   ├── src/
│   │   ├── domain/                  # pure business logic, zero framework deps
│   │   │   ├── case/
│   │   │   │   ├── Case.ts              # entity + invariants
│   │   │   │   ├── CaseStatus.ts        # value object / enum
│   │   │   │   ├── RiskLevel.ts         # value object + calculation
│   │   │   │   ├── TriageDecision.ts    # value object
│   │   │   │   └── AuditEntry.ts        # entity
│   │   │   ├── rules/
│   │   │   │   ├── ClosureRuleEngine.ts # composable closure rules
│   │   │   │   ├── ClosureRule.ts       # rule interface
│   │   │   │   └── rules/               # one file per rule (see §9)
│   │   │   └── errors/
│   │   │       └── DomainError.ts       # base + subclasses
│   │   ├── application/             # use cases, orchestration
│   │   │   ├── services/
│   │   │   │   ├── CaseService.ts
│   │   │   │   ├── TriageService.ts
│   │   │   │   └── AuditService.ts
│   │   │   └── ports/                   # interfaces the app depends on
│   │   │       ├── CaseRepository.ts
│   │   │       └── AuditRepository.ts
│   │   ├── infrastructure/          # adapters implementing ports
│   │   │   ├── repositories/
│   │   │   │   ├── InMemoryCaseRepository.ts
│   │   │   │   └── InMemoryAuditRepository.ts
│   │   │   ├── seed/
│   │   │   │   └── seedData.ts
│   │   │   └── logging/
│   │   │       └── logger.ts
│   │   ├── api/                     # HTTP layer (Express)
│   │   │   ├── routes/
│   │   │   │   ├── cases.routes.ts
│   │   │   │   └── health.routes.ts
│   │   │   ├── controllers/
│   │   │   │   └── CaseController.ts
│   │   │   ├── middleware/
│   │   │   │   ├── auth.ts              # attaches fake user + role
│   │   │   │   ├── errorHandler.ts
│   │   │   │   └── requestLogger.ts
│   │   │   ├── dto/
│   │   │   │   └── caseDto.ts           # request/response shapes + zod schemas
│   │   │   └── app.ts               # express app assembly
│   │   ├── config/
│   │   │   └── container.ts         # manual DI wiring (composition root)
│   │   └── server.ts                # entrypoint
│   └── tests/
│       ├── domain/                  # rule engine, risk calc — the bulk of tests
│       ├── application/             # service orchestration tests
│       └── api/                     # supertest integration tests (thin)
│
├── client/
│   ├── src/
│   │   ├── api/                     # typed fetch client
│   │   ├── domain/                  # shared read-only view types, mirrors server DTOs
│   │   ├── features/
│   │   │   ├── case-list/
│   │   │   ├── case-detail/
│   │   │   │   ├── TriageForm.tsx
│   │   │   │   ├── ClosureStatusPanel.tsx  # "why blocked" UI
│   │   │   │   └── AuditTrail.tsx
│   │   │   └── auth/                # role switcher (fake auth, see §10)
│   │   ├── components/              # shared dumb UI components
│   │   ├── hooks/
│   │   └── app/                     # routing, providers, layout
│   └── tests/
│
├── shared/                          # types shared client/server (risk enums, DTO shapes)
│   └── contracts.ts
│
├── decisions.md                     # ADR-lite log (see §17 note)
└── README.md
```

**Why a `shared/` package:** in a real MERN split repo you'd publish an `@app/contracts`
package; here a single TS project with a shared folder + path alias gets 90% of the
value (compile-time guarantee that FE and BE agree on shapes) for near-zero setup cost.

**MVP cut:** no monorepo tooling (Nx/Turborepo) — plain npm workspaces (2 packages:
client, server) is enough for this size.

---

## 2 & 3. Layers and Responsibilities

| Layer | Responsibility | Depends on | Must NOT depend on |
|---|---|---|---|
| **Domain** | Entities, value objects, invariants, the closure rule engine. Pure TS, no I/O, no Express, no framework types. | nothing | application, infra, api |
| **Application** | Use-case orchestration: load case via repo port, call domain rules, persist, emit audit entry. Transaction-script-shaped, thin. | domain, ports (interfaces) | infra, api (only interfaces) |
| **Infrastructure** | Concrete repository implementations (in-memory now, Mongo later), logging sink, seed data. | application's port interfaces, domain | api |
| **API** | HTTP concerns only: routing, request validation (parse+shape), auth middleware, mapping domain errors → HTTP status, DTO mapping. | application | — (top of the stack) |
| **Client** | Presentation, optimistic-safe UX, calls API, renders closure-blocker reasons, role-based UI hints (UX only, not security). | API contracts (shared types) | server internals |

Dependency rule: **arrows point inward**. API → Application → Domain. Infrastructure
implements interfaces *owned by* Application (ports live in `application/ports`, not
`infrastructure`) — classic dependency inversion, the one Clean Architecture detail
worth being deliberate about here, because it's exactly what makes the future Mongo
swap (§16) a non-event.

---

## 4. Data Flow

Example: Compliance Manager submits triage decision.

```
Browser (TriageForm)
  → POST /api/cases/:id/triage  { riskLevel, decisionNotes, requiresInvestigation, requiresCorrectiveAction }
  → [api] auth middleware: resolves current fake user + role, attaches req.user
  → [api] requestLogger middleware: logs method/path/user/correlationId
  → [api] CaseController.triage()
      - validates request shape (zod schema) → 400 on shape errors
      - calls TriageService.recordTriage(caseId, user, input)
  → [application] TriageService
      - loads Case via CaseRepository port
      - checks user.role can triage (delegates to domain Case.assertCanTriage(role))
      - constructs TriageDecision value object (validates risk enum, business validity)
      - calls case.applyTriage(decision) — domain entity mutates itself, enforcing invariants
        (e.g. cannot triage a closed case)
      - persists updated case via CaseRepository.save()
      - creates AuditEntry via AuditService, persists via AuditRepository
      - returns updated Case + fresh ClosureEvaluation (see §9)
  → [api] controller maps domain object → response DTO
  → [client] updates case detail state, re-renders ClosureStatusPanel with blocker reasons
```

Read path (GET case list / detail) is the same shape minus the mutation: Controller →
Service (read-only) → Repository → DTO mapping. Closure evaluation is **computed on
every read**, not stored — it's a derived projection of current case state (see §9),
so it can never go stale.

Errors flow via typed `DomainError` subclasses thrown in domain/application layers,
caught once in `errorHandler` middleware (§12) — controllers don't try/catch business
errors individually.

---

## 5. Domain Models

### Entity: `Case` (aggregate root)
```
Case {
  id: CaseId
  title: string
  description: string
  reportedAt: Date
  reportedBy: string
  status: CaseStatus            // Reported | Triaged | Closed
  riskLevel: RiskLevel | null   // set at triage
  triageDecision: TriageDecision | null
  requiresInvestigation: boolean
  investigationOutcome: InvestigationOutcome | null   // null until recorded
  requiresCorrectiveAction: boolean
  correctiveActionStatus: 'open' | 'completed' | null
  reviewNote: string | null
  closedAt: Date | null
  closedBy: string | null
  version: number                // optimistic concurrency, cheap to add now
}
```

Invariants enforced *inside* the entity (not in services):
- `applyTriage()` throws if `status === Closed`.
- `close()` throws if `ClosureRuleEngine` reports not-ready (delegates, doesn't duplicate rules).
- `recordInvestigationOutcome()` / `recordCorrectiveActionStatus()` throw if closed.
- Setting fields directly from outside is impossible — only through methods (no public setters, TS `private`/readonly fields).

### Value Objects
- **`RiskLevel`**: `Low | Medium | High | Critical`, plus the *calculation* — derived
  from triage inputs (e.g. injury flag, hazard flag, repeat-incident flag → score →
  level). This calculation is a pure function, independently unit tested (proposal
  explicitly calls this out as a "good area to test").
- **`TriageDecision`**: immutable record of { riskLevel, requiresInvestigation,
  requiresCorrectiveAction, decidedBy, decidedAt, notes }.
- **`CaseStatus`**: enum with legal transition table (`Reported → Triaged → Closed`),
  transition-checked in one place, not scattered `if` statements.

### Entity: `AuditEntry`
```
AuditEntry {
  id, caseId, action: 'triaged' | 'closed' | 'investigation_recorded' | 'corrective_action_updated'
  performedBy, performedAt, summary, metadata (snapshot of relevant fields)
}
```
Append-only. No update/delete operations exposed anywhere — enforced by the repository
port simply not having those methods (can't misuse an API that doesn't exist).

### Domain Service (not an entity): `ClosureRuleEngine`
See §9 — deliberately separate from `Case` itself because it composes multiple
independent rules and needs to return a **list of reasons**, not just a boolean.

**MVP cut:** no `User`/`Organization` aggregate — auth is a lightweight fake identity
(§10), not a modeled domain concept, since it's not what's being assessed here.

---

## 6. API Design

REST, resource-oriented, versioned prefix for future-proofing:

```
GET    /api/cases                    list cases (summary shape: id, title, status, riskLevel)
GET    /api/cases/:id                full case detail incl. closureEvaluation + audit trail
POST   /api/cases/:id/triage         record triage decision        (role: Manager)
POST   /api/cases/:id/investigation  record investigation outcome  (role: Manager)
POST   /api/cases/:id/corrective-action  update corrective action status (role: Manager)
POST   /api/cases/:id/close          close the case                (role: Manager)
GET    /api/cases/:id/audit          audit trail for a case
GET    /api/me                       current fake identity + role (drives client UI)
```

Design choices:
- **Action-oriented sub-resources** (`/triage`, `/close`) rather than generic
  `PATCH /cases/:id` — closure rules are *state transitions with meaning*, not
  arbitrary field edits. API expresses the domain (task-based API, common in
  DDD-flavored REST) rather than a REST-purist CRUD shape that would hide intent
  and make authorization/validation per-action awkward.
- `GET /api/cases/:id` returns `closureEvaluation: { canClose: boolean, blockers: string[] }`
  inline — client never has to separately ask "can I close this?"; it's part of the
  resource representation, always fresh, matches proposal's "closure helper" ask.
- Every mutating endpoint returns the **updated case + updated closureEvaluation**,
  so client state doesn't get stale after a POST — no extra round trip needed.
- Errors: standard shape `{ error: { code, message, details? } }`, HTTP status mapped
  from `DomainError` subclass (§12).

**MVP cut:** no pagination/filtering on list endpoint (small fixed seed dataset),
no PATCH-based partial updates, no HATEOAS links.

---

## 7. Repository Pattern

```ts
// application/ports/CaseRepository.ts
interface CaseRepository {
  findById(id: CaseId): Promise<Case | null>;
  findAll(): Promise<Case[]>;
  save(caseEntity: Case): Promise<void>;
}

interface AuditRepository {
  append(entry: AuditEntry): Promise<void>;
  findByCaseId(caseId: CaseId): Promise<AuditEntry[]>;
}
```

- Interfaces owned by `application` layer (consumer-owned interface — classic
  Dependency Inversion, not "repository defines its own contract").
- `InMemoryCaseRepository` stores a `Map<CaseId, Case>`, returns **clones** on read
  (defensive copy) so callers can't mutate stored state by reference and bypass
  entity invariants.
- All methods async (`Promise`-returning) even though in-memory is sync internally —
  this is the one deliberate "pretend it's a real DB" seam, so swapping to Mongo
  (§16) changes zero call sites.
- Repository does **no business logic** — not even "is this case closed" checks.
  Pure storage. Every rule question is answered by domain/application layers.

---

## 8. Service Layer (Application Layer)

Thin orchestration, one service per use-case family:

- **`TriageService`**: `recordTriage()` — load, authorize (delegates to domain),
  apply, persist, audit.
- **`ClosureService`**: `evaluateClosure(caseId)` (pure read, no persistence),
  `closeCase(caseId, user)` (re-evaluates, throws if blocked, else closes + audits).
- **`CaseQueryService`**: read-only listing/detail assembly, including attaching
  `closureEvaluation` and recent audit summary to the detail DTO.
- **`AuditService`**: single place that constructs `AuditEntry` records — every
  mutating service calls through here rather than constructing audit rows ad hoc,
  so the audit shape can't drift between call sites.

Rule: services **never contain conditionals that encode business rules** (e.g. no
`if (riskLevel === 'High' && !reviewNote)` in a service) — that always belongs in
domain/`ClosureRuleEngine`. A service that starts accumulating `if` statements about
*business meaning* is a signal the logic escaped the domain layer, which defeats the
point of this whole architecture in a rules-heavy assessment. Services are allowed
conditionals about *flow control* (not found → throw NotFoundError).

---

## 9. Business Rule Engine (the core of this exercise)

Proposal lists 6 closure preconditions. Naive approach: one big function with nested
`if`s. Instead: **composable rule objects**, each independently testable, engine
aggregates results.

```ts
// domain/rules/ClosureRule.ts
interface ClosureRule {
  readonly code: string;
  evaluate(c: Case): ClosureRuleResult;   // { satisfied: boolean; reason?: string }
}

// domain/rules/ClosureRuleEngine.ts
class ClosureRuleEngine {
  constructor(private rules: ClosureRule[]) {}
  evaluate(c: Case): ClosureEvaluation {
    const results = this.rules.map(r => r.evaluate(c));
    const blockers = results.filter(r => !r.satisfied).map(r => r.reason!);
    return { canClose: blockers.length === 0, blockers };
  }
}
```

Concrete rules (one file each, `domain/rules/rules/`):
- `MustBeTriagedRule` — status must be `Triaged` (not `Reported`).
- `HighRiskRequiresReviewNoteRule` — if riskLevel in {High, Critical}, `reviewNote` non-empty.
- `InvestigationRequiresOutcomeRule` — if `requiresInvestigation`, `investigationOutcome` set.
- `CorrectiveActionMustNotBeOpenRule` — if `requiresCorrectiveAction`, status !== 'open'.

Engine is assembled once in the composition root (`config/container.ts`) with the
full rule list — adding a new closure rule later means adding one file + one line in
the container, not touching a monolith function. Directly demonstrates Open/Closed
and is the single strongest "senior judgement" signal in the whole exercise, worth
spending real budget on.

`Case.close()` calls the engine itself and throws `ClosureBlockedError(blockers)` if
not ready — so **the rule can never be bypassed** by a service or controller calling
persistence directly, because the invariant lives on the aggregate, not floating in
a service function.

Same `ClosureEvaluation` shape powers both `close()`'s enforcement *and* the read-side
"why is this blocked" helper (§6) — one source of truth, not two parallel
implementations that could drift.

**MVP cut:** rules are not user-configurable/data-driven (no rule-authoring UI) —
hardcoded rule set is appropriate for this scope; a real product might externalize
rule config, out of scope here.

---

## 10. Authorization Strategy

Proposal requires: "Viewer/Auditor cannot triage or close." Roles: `Manager`,
`Viewer`.

- **Fake identity, real enforcement.** No real login (out of scope, explicitly not
  needed) — a `x-user-role` header or a `/api/me` + in-memory "current user" toggle
  simulates identity. What matters for the assessment is that **enforcement is real**,
  not the login flow.
- Enforcement happens in **two places by design, not by accident**:
  1. **Domain-level**: `Case.assertCanTriage(role)` / `assertCanClose(role)` — thrown
     as `AuthorizationError` if role lacks permission. This is the layer that matters;
     it's what makes the rule "real" per the proposal's "enforce in backend/domain
     logic, not only UI" instruction.
  2. **UI-level**: disable/hide triage & close controls for Viewer role — pure UX,
     never trusted as the actual gate.
- This is **not** a general RBAC framework (permissions matrix, policy engine) —
  over-engineering for two roles and a handful of actions. A simple
  `Role → allowed actions` capability check colocated with the entity is proportionate.
- Middleware (`auth.ts`) resolves role from header/session, attaches `req.user`;
  controller passes `req.user` into service calls; service passes into domain method.
  Authorization decision is made **once, in the domain**, not re-implemented per
  controller.

**MVP cut:** no per-case ownership/assignment rules, no organization-level scoping —
single flat case list, two roles, binary allow/deny.

---

## 11. Validation Strategy

Two distinct kinds of validation, deliberately not conflated:

1. **Shape/type validation** (is this a well-formed request?) — `zod` schemas in
   `api/dto/`, run in controller/middleware before touching application layer.
   Failure → `400 Bad Request` with field-level details. Never has business
   meaning — it's "did the client send a string where we need an enum."
2. **Business rule validation** (is this request *allowed* given case state?) — lives
   in domain (entity invariants + `ClosureRuleEngine`). Failure → `409 Conflict` or
   `422 Unprocessable Entity` depending on error subtype, via typed `DomainError`.

Rationale for the split: shape validation is infrastructure concern (would exist
even for a domain with zero business rules); rule validation is the actual product.
Conflating them (e.g. rules-as-zod-refinements) would leak business logic into the
HTTP layer and make rules untestable without spinning up Express — exactly the
mistake this architecture is designed to avoid.

**MVP cut:** no client-side duplicate validation library beyond basic form
required-field checks — server is the single source of truth; client validation is
UX-only (fast feedback), never assumed correct.

---

## 12. Error Handling

```
domain/errors/DomainError.ts (abstract base)
  ├── ValidationError        → 400
  ├── NotFoundError          → 404
  ├── AuthorizationError     → 403
  ├── InvalidStateError      → 409   (e.g. triage on closed case)
  └── ClosureBlockedError    → 422   (carries blockers[] for client display)
```

- Domain/application layers **throw**, never return error codes or `{success:false}`
  objects — keeps business logic readable and composable (can't forget to check a
  return value).
- Single Express error-handling middleware (`api/middleware/errorHandler.ts`) is the
  **only** place that knows about HTTP status codes. It pattern-matches on
  `DomainError` subclass → status + response shape. Controllers have zero try/catch
  for business errors (just let them propagate; Express's error middleware catches).
- Unknown/unexpected errors (bugs) → logged with stack trace, generic 500 to client
  (never leak internals).
- Client: a thin API client wrapper turns non-2xx responses into typed errors the UI
  can branch on (e.g. show blockers list specifically for 422 `ClosureBlockedError`,
  generic toast for everything else).

---

## 13. Logging

- Structured JSON logs (even a minimal `console.log(JSON.stringify(...))` wrapper is
  fine at this scope — no need for Winston/Pino given the timebox, but the *interface*
  (`logger.info(event, meta)`) is written so swapping the implementation later is
  free).
- Two concerns, kept separate:
  - **Operational log** (request in/out, latency, errors) — `requestLogger` middleware,
    dev-facing.
  - **Audit trail** (`AuditEntry`) — product-facing, persisted, user-visible, part of
    the domain model (§5), not a logging concern at all. This distinction matters:
    audit trail must survive and be queryable/displayable; operational logs don't.
    Conflating them (e.g. "just log triage events and grep later") would fail the
    proposal's explicit "view an audit trail" requirement.
- Correlation ID generated per request (simple uuid), attached to both log lines and
  error responses, so a support conversation ("case X wouldn't close") can be traced.

**MVP cut:** no external log aggregation (ELK/Datadog) — stdout is enough for local
dev and for review-call purposes.

---

## 14. Testing Strategy

Proposal explicitly says "judgement, not coverage" — so allocate test effort where
domain risk actually is: **rule engine and entity invariants get the most tests by
far**; API layer gets thin smoke coverage.

| Layer | Tool | What's tested | Depth |
|---|---|---|---|
| Domain (rules, entity, risk calc) | Vitest/Jest, no mocks needed (pure functions) | Every closure rule in isolation + combined engine; risk level calculation matrix; status transition guards; authorization guards | **Heavy** — the assessment's real subject matter |
| Application (services) | Vitest + in-memory fake repos (the real in-memory repo doubles as its own test double — no separate mock needed) | Triage records audit entry; close() rejects when blocked and surfaces reasons; role check propagates from controller to domain | Medium |
| API (routes) | Supertest, real Express app, in-memory repo | 2-3 end-to-end smoke tests: happy path triage→close, Viewer gets 403, malformed body gets 400 | Light — proves wiring, not logic |
| Client | React Testing Library | ClosureStatusPanel renders blocker list correctly given a fixture evaluation; TriageForm disabled for Viewer role | Light — a couple of high-value component tests, not exhaustive |

Directly enumerated by proposal, all covered: risk calc, triage→status transition,
high-risk-needs-review-note, investigation-required, corrective-action-open, viewer
cannot triage/close, closed-not-editable, audit-entry-on-triage, closure-helper-blockers.

**Why domain tests need no mocking framework:** domain is framework-free by
construction (§2), so tests are plain function calls on plain objects — fast, no
test-double ceremony, which is itself evidence the layering is doing its job.

---

## 15. Scalability Strategy

Scope honestly: this is an assessment, not a system expected to handle real load. The
useful thing to demonstrate is that the architecture **doesn't block** scaling later,
not that scaling is solved now.

- **Statelessness**: no in-process session state beyond the fake-identity header —
  API server itself is horizontally scalable once persistence is real (in-memory repo
  is the only thing that isn't, and it's explicitly a placeholder, §16).
- **Read/write separation is already implicit**: `CaseQueryService` (reads) vs
  `TriageService`/`ClosureService` (writes) are separate classes — cheap now, but
  means read replicas / caching could be introduced behind `CaseQueryService` later
  without touching write paths.
- **Rule engine scales with rule count, not case count** — O(rules) per evaluation,
  independent of dataset size; no risk of the interesting logic becoming a bottleneck.
- **Audit as append-only log** is naturally friendly to future event-sourcing /
  separate audit store (e.g. write to a dedicated audit service or stream) without
  changing the domain model, since `AuditEntry` creation is already isolated in
  `AuditService`.

**MVP cut:** no caching layer, no queueing, no horizontal-scaling config — would be
pure speculation at this scope and isn't what's being assessed.

---

## 16. Future Mongo Migration

Direct payoff of the repository pattern (§7) and layering (§2):

1. Add `MongoCaseRepository implements CaseRepository` and
   `MongoAuditRepository implements AuditRepository` in `infrastructure/repositories/`.
2. `Case` domain entity needs a `toPersistence()`/`fromPersistence()` mapping pair
   (or a Mongoose schema mapped to/from the domain entity) — domain entity itself
   stays framework-free, Mongoose document shape is an infrastructure concern, never
   imported into `domain/`.
3. Swap the binding in `config/container.ts` (the one composition root) — zero
   changes to `application`, `domain`, or `api` layers, because they only ever
   depended on the `CaseRepository` interface.
4. Add indices (`status`, `riskLevel` for list filtering) and consider whether
   `Case` should be one document (simpler, matches aggregate boundary — case +
   embedded triage decision, one document per case) or normalized across
   collections (`audit_entries` as its own collection makes sense regardless,
   since it's append-only and queried independently — this one probably stays
   separate even in the in-memory version, for exactly this reason).
5. `id` type changes from a generated string to Mongo `ObjectId` — isolated to the
   `CaseId` value object's construction, doesn't ripple.
6. Transactionality: multi-document writes (case update + audit append) currently
   "atomic" only because in-memory is single-threaded/synchronous underneath async
   wrappers; Mongo migration should introduce a Mongo session/transaction wrapping
   both writes in `TriageService`/`ClosureService`, or accept eventual-consistency
   with a documented trade-off — worth flagging explicitly rather than silently
   losing atomicity.

Exactly why repository interfaces live in `application/ports` and infrastructure only
ever *implements*, never *defines*, the contract: the migration is additive (new
adapter + one wiring change), not a rewrite.

---

## 17. Documentation of trade-offs (for the README/decisions log)

Every "MVP cut" note above should resurface verbatim in the README's "what I
deliberately skipped" section — proposal-required and also just honest engineering
communication. Suggest keeping a running `decisions.md` (ADR-lite, one paragraph per
decision) started now, not reconstructed after the fact from memory.

---

## Summary of what's actually being assessed here

Reading between the lines of the proposal: they've handed a rules-and-audit domain
almost tailor-made to reward (a) rule logic separated from HTTP framework, (b)
authorization enforced server-side not just hidden in UI, (c) closure evaluation
computed once and reused for both enforcement and explanation, (d) tests that target
business rules over CRUD plumbing. Every layering decision above traces back to one
of those four. Nothing here is architecture for architecture's sake — a flatter
structure would work for a toy CRUD app, but would make the closure rule engine (the
actual point of the exercise) untestable in isolation and easy to accidentally
bypass.
