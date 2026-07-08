# Decisions Log

Cheat sheet for defending this implementation. One entry per architectural choice:
what was decided, what else was considered, why this won, the trade-off accepted, and
how it would evolve if this became a real production system.

---

## 1. Clean Architecture layering (domain → application → infrastructure/api)

- **Decision:** four layers, dependency arrows point inward only. Domain
  (`server/src/domain`) is pure TypeScript with zero framework imports. Application
  orchestrates. Infrastructure and API both depend on domain/application, never the
  reverse.
- **Alternatives considered:** a flatter MVC-style structure (routes → one big
  "services" folder → a DB layer); a feature-folder structure with no cross-cutting
  layers at all.
- **Why this one:** the domain here (compliance closure rules, RBAC) is the actual
  point of the exercise. A flatter structure would work for CRUD, but would let
  business rules leak into controllers with no compiler-enforced boundary stopping it.
  Verified with grep during a refactor pass — zero layering violations anywhere.
- **Trade-offs:** more files, more indirection for a project this size than a flatter
  structure would need. Justified because the interesting logic (rule engine,
  permissions) benefits directly from the isolation; not justified for a pure CRUD
  slice with no real business rules.
- **In production:** same shape, scaled by splitting `domain` into bounded contexts if
  the product grows multiple unrelated rule sets (e.g. billing rules alongside
  compliance rules) — each context gets its own domain/application pair, sharing only
  infrastructure primitives.

---

## 2. Repository Pattern (ports in application, adapters in infrastructure)

- **Decision:** `CaseRepository`/`AuditRepository` interfaces live in
  `application/ports`, owned by the consumer (Dependency Inversion). Concrete
  `InMemoryCaseRepository`/`InMemoryAuditRepository` implement them in
  `infrastructure/repositories`.
- **Alternatives considered:** call storage directly from services with no interface
  (fastest to write, couples every service to "in-memory" forever); an ORM-style
  active-record pattern on `Case` itself (entity knows how to save itself).
- **Why this one:** the interface is the seam that makes swapping storage later an
  additive change, not a rewrite. Active record was rejected because it couples the
  domain entity to persistence — `Case` stays pure TypeScript with zero I/O.
- **Trade-offs:** more ceremony (interface + two implementations of everything, even
  though only one implementation exists today) for a benefit that only pays off if
  storage actually changes. Accepted because the assessment explicitly asks for a
  future Mongo migration path.
- **In production:** add `MongoCaseRepository`/`MongoAuditRepository` implementing the
  same interfaces. `Case.toSnapshot()`/`fromSnapshot()` (built for exactly this) become
  the document mapping. The only file that changes is `config/container.ts` — nothing
  in domain, application, or API is touched.

---

## 3. In-memory storage over MongoDB, for now

- **Decision:** `Map`-backed repositories, no real database.
- **Alternatives considered:** wiring real MongoDB (or a Mongo-compatible embedded
  store) from day one, since the proposal explicitly allows it.
- **Why this one:** proposal explicitly says "please do not spend most of the timebox
  on infrastructure" — a real DB adds connection management, migrations, and
  Docker/setup friction that doesn't demonstrate anything the Repository Pattern
  interface doesn't already prove. `Case.toSnapshot()` stores plain data (not live
  references), which is the one property that actually matters for correctness and is
  identical whether the backing store is a `Map` or Mongo.
- **Trade-offs:** no persistence across restarts, no multi-instance support, and the
  rate limiter's counter (also in-memory) resets per instance too. All explicitly
  called out in the README's "Known limitations."
- **In production:** swap via #2 above. Additionally: `AuditEntry` is naturally
  append-only and queried independently of `Case` already — in Mongo this argues for
  its own collection regardless of whether `Case` becomes one document or several.

---

## 4. ClosurePolicy as composable rule classes, not one function

- **Decision:** each closure precondition (`MustBeTriagedRule`,
  `HighRiskRequiresReviewNoteRule`, `InvestigationRequiresOutcomeRule`,
  `CorrectiveActionMustNotBeOpenRule`) is its own class implementing a shared
  `ClosureRule` interface. `ClosurePolicy` runs the array and collects blockers.
- **Alternatives considered:** one function with nested `if`/`&&` chains; a
  data-driven rule config (JSON rules interpreted at runtime).
- **Why this one:** Strategy/Composite pattern — each rule is independently unit
  tested with zero mocking, and adding rule #5 later is one new file + one line in
  `container.ts`, never touching existing rules (Open/Closed Principle). The
  data-driven config was rejected as over-engineering — no requirement exists for
  non-developers to author rules, so a config DSL would add indirection with no
  buyer.
- **Trade-offs:** four small files instead of one function — more to navigate for a
  reader unfamiliar with the pattern, in exchange for testability and extensibility
  that paid off immediately (23+ domain tests with no test doubles).
- **In production:** the same `ClosureEvaluation` shape (`canClose` + `blockers[]`)
  already powers both server enforcement and the client's "why is this blocked" UI —
  that dual-use is the part that should never be re-derived twice. If rules ever
  needed to be authored by non-engineers, this is the extension point to swap in a
  data-driven engine behind the same `ClosureRule` interface.

---

## 5. `Case` never calls `PermissionService` or `ClosurePolicy` itself

- **Decision:** the aggregate root enforces only structural invariants (valid status
  transitions, closed-is-immutable). Role checks and closure-rule evaluation are the
  application service layer's job — `Case.close(evaluation, closedBy)` takes an
  already-computed `ClosureEvaluation` and just refuses to close if it says no.
- **Alternatives considered:** a "smart entity" where `Case.close(role, permissionService,
  closurePolicy)` does everything itself.
- **Why this one:** keeps `Case` testable with zero mocking — every domain test
  constructs a plain `Case` and calls a method, no collaborators to fake. It also
  means permission/closure-rule logic can't accidentally exist in two places (entity
  and service) drifting apart.
- **Trade-offs:** the caller (application service) has more responsibility — it must
  remember to call `PermissionService.assertCan()` and `ClosurePolicy.evaluate()`
  before calling `case.close()`. Mitigated by every service consistently following the
  same authorize → delegate → persist → audit shape.
- **In production:** unchanged — this separation is what makes the domain layer
  portable to a different transport (a gRPC service, a CLI tool) without dragging
  Express or HTTP concerns anywhere near it.

---

## 6. Defense in depth: `requireRole` middleware AND `PermissionService.assertCan`

- **Decision:** authorization checked twice — once cheaply at the route (`requireRole`)
  and once unconditionally in the service (`PermissionService.assertCan`).
- **Alternatives considered:** route-level only (simpler, one check); service-level
  only (skip the middleware, let every request reach the service before being
  rejected).
- **Why this one:** the route check is fast-fail but bypassable by a routing mistake, a
  middleware bug, or a future non-HTTP caller (a queue worker, a script, a test calling
  the service directly). The service-level check is unconditional — nothing can
  construct a mutation without going through it. Two independent gates that both have
  to agree is a fundamentally different risk profile than trusting one gate.
- **Trade-offs:** the same authorization decision is technically computed twice per
  request — negligible cost (`Set.has` lookups), worth it for the guarantee.
- **In production:** unchanged in shape; `attachUser` is the one function that would
  be replaced with real session/token verification — `PermissionService`,
  `ClosurePolicy`, and every service are unaffected by that swap.

---

## 7. Fake identity (`x-user-role` header) instead of real authentication

- **Decision:** no login. A client declares its role via a header;
  `attachUser` trusts it after validating it's one of the three known roles.
- **Alternatives considered:** building a minimal real auth flow (even a fake
  JWT-based one) to demonstrate the pattern.
- **Why this one:** proposal explicitly scopes real authentication out. Building fake
  auth theater (a login screen that doesn't actually protect anything) would be worse
  than being honest that identity is client-declared — it would look like security
  that isn't there.
- **Trade-offs:** anyone can claim any role by setting a header. Explicitly documented
  as an accepted, known limitation (README, security audit) — not a bug, a scope
  boundary.
- **In production:** replace `attachUser`'s body with real verification (session
  cookie, JWT, whatever the platform uses) that populates the same `req.user` shape.
  Every downstream consumer (`requireRole`, every service's `PermissionService.assertCan`
  call) is unaffected — they only ever depended on `AuthenticatedUser { id, role }`,
  never on how it was derived.

---

## 8. Validation split: Zod (shape) vs domain (business rules), never merged

- **Decision:** Zod schemas validate request shape only (400 on failure). Business
  rules (422 `ClosureBlockedError`, 409 `InvalidStateError`) live entirely in the
  domain/application layers.
- **Alternatives considered:** encoding business rules as Zod `.refine()`/`.superRefine()`
  calls in the same schemas (e.g. "reviewNote required if riskLevel is High").
- **Why this one:** shape validation is infrastructure — it would exist even for a
  domain with zero business rules. Conflating the two would leak business logic into
  the HTTP layer and make rules untestable without spinning up Express, which defeats
  the entire point of the domain-layer investment above.
- **Trade-offs:** two failure modes (400 vs 422/409) for what a caller might perceive
  as "my request was rejected" — slightly more nuanced client-side error handling
  needed. Worth it for keeping rules in one place.
- **In production:** unchanged — this split scales fine; the only thing that would
  change is possibly generating the Zod schemas from an OpenAPI spec rather than
  hand-writing them, purely a shape-validation concern.

---

## 9. React Query as the only state manager — no Redux/Zustand

- **Decision:** all server data lives in the React Query cache. The only client-only
  state is the fake-role toggle (`useAuth`, a few bytes in `localStorage`) and
  per-form state (owned by React Hook Form).
- **Alternatives considered:** Redux Toolkit or Zustand for global app state, with
  server data normalized into it.
- **Why this one:** this app has no client-only state complex enough to need a global
  store — a global store would be managing data that already has a perfectly good
  owner (the query cache). Redux/Zustand solve cross-component synchronization
  problems this app doesn't have.
- **Trade-offs:** if the app grew significant client-only state (multi-step wizards,
  complex UI-only interactions spanning many components), this choice would need
  revisiting. Not a concern at this scope.
- **In production:** revisit only if genuine client-only state complexity emerges
  (not server data — that always belongs in the query cache regardless of app size).

---

## 10. No optimistic updates, anywhere

- **Decision:** every mutation invalidates and refetches; nothing patches the cache
  optimistically before the server responds.
- **Alternatives considered:** optimistic updates on the lower-risk mutations
  (investigation outcome, corrective action status) since they're less likely to be
  rejected than triage/close.
- **Why this one:** every mutation response carries a server-computed
  `closureEvaluation` derived by `ClosurePolicy`. Optimistically patching, say,
  `investigationOutcome` would leave `closureEvaluation` stale until the refetch
  resolves (briefly showing a blocker that was just resolved), or require
  re-implementing `ClosurePolicy` in JavaScript just to guess the post-mutation
  state — the exact single-source-of-truth violation the whole architecture avoids.
  The in-memory backend also responds in single-digit milliseconds locally, so there's
  no real latency to hide.
- **Trade-offs:** every action has a visible (if brief) loading state instead of
  feeling instant. Accepted — correctness over perceived speed for a compliance tool
  where a wrong-looking-then-corrected UI state is worse than a spinner.
- **In production:** revisit if real network latency (not localhost) makes the
  loading state noticeable. Even then, only apply optimism to fields with no derived
  server-computed state depending on them.

---

## 11. DTOs and validation schemas hand-mirrored client/server, not a shared package

- **Decision:** `client/src/api/types.ts` and `client/src/validation/caseSchemas.ts`
  are manually-kept-in-sync copies of the server's `application/dto/CaseDto.ts` and
  `api/validators/caseValidators.ts`.
- **Alternatives considered:** a real `shared/` npm workspace package (own
  `package.json`, added to root `workspaces`) imported by both sides.
- **Why this one:** the proper shared-package version is legitimate infrastructure
  work — it just wasn't earned at this project's scope, and doing it informally (a
  relative import reaching across the workspace boundary) breaks TypeScript's
  `rootDir` resolution, a bug already hit once and fixed differently (server
  `tsconfig.json`).
- **Trade-offs:** the biggest accepted trade-off in this codebase. A schema change on
  one side requires a matching manual edit on the other; nothing enforces they stay in
  sync except discipline and this decisions log.
- **In production:** the first thing to fix. Either a real shared workspace package,
  or generate client types from the server (OpenAPI codegen, tRPC, or similar) so
  there's exactly one source of truth.

---

## 12. Vitest over Jest

- **Decision:** kept Vitest (already used throughout) instead of migrating to Jest
  despite the original test-phase spec naming Jest.
- **Alternatives considered:** migrating all 33 existing tests to Jest + ts-jest to
  match the letter of the spec.
- **Why this one:** asked directly rather than silently picking — same
  describe/it/expect API, already configured, zero functional difference for this
  project's needs. Migration would be pure tooling churn for identical test
  semantics.
- **Trade-offs:** doesn't match a reviewer's literal checklist if they're grepping for
  "jest" specifically. Accepted; confirmed with the user before proceeding.
- **In production:** a real team's existing tooling standard would decide this, not
  personal preference — if the rest of the org uses Jest, migrating for consistency
  would be worth the one-time cost.

---

## 13. Three routes, not one per "page" (Timeline/Audit/Closure Assistant/Decision Panel)

- **Decision:** those four are composed sections/tabs inside one `CaseDetailPage`
  route, not four separate URLs.
- **Alternatives considered:** a route per section (`/cases/:id/timeline`,
  `/cases/:id/audit`, etc.), matching the literal page names in the brief.
- **Why this one:** the proposal's actual flow is reviewing one case holistically.
  Separate routes would force re-fetching `CaseDetailDto` on every tab switch for zero
  benefit, since one fetch already contains everything all four sections need
  (`closureEvaluation` embedded inline).
- **Trade-offs:** deep-linking to a specific tab isn't supported (no `?tab=audit` query
  param) — acceptable at this scope, a five-minute addition later if needed.
- **In production:** add tab state to the URL (search param or route param) if
  deep-linking to a specific section becomes a real user need; the data-fetching
  shape doesn't need to change either way.

---

## 14. Timeline and AuditTrail render the same data twice

- **Decision:** both components consume the same `AuditEntryDto[]` — Timeline as a
  narrative (icon + one-line summary), AuditTrail as a literal table (action code,
  exact timestamp, actor).
- **Alternatives considered:** one generic list component trying to serve both a quick
  scan and a literal audit record.
- **Why this one:** different audiences, different jobs. A Compliance Manager wants
  "what happened, fast." An Auditor wants the unmassaged record. Forcing one format to
  serve both tends to satisfy neither well; rendering the same array two ways is cheap
  (both are pure functions, no extra fetch).
- **Trade-offs:** two components to maintain if the audit entry shape changes, instead
  of one. Minor — both are small, pure, and the shared source data means they can't
  drift on content, only on presentation.
- **In production:** unchanged; if entry volume grew large, AuditTrail would need
  pagination before Timeline would (a literal table read by an Auditor cares about
  completeness more than a narrative scan does).

---

## 15. Review-note-required-for-high-risk stays server-only, never mirrored client-side

- **Decision:** the client shows descriptive text ("required for this risk level")
  next to the review-note field, but never enforces it — no client-side "required
  when risk is High/Critical" validation.
- **Alternatives considered:** adding that condition to the client Zod schema, which
  was the natural next step while building the form and was caught mid-implementation
  before being committed.
- **Why this one:** that condition is `HighRiskRequiresReviewNoteRule`, living solely
  in the server's `ClosurePolicy`. Encoding it client-side would be the client
  re-deriving a business rule — explicitly ruled out earlier in the build ("business
  rules must never exist in React"). It also preserves the one-step UX of typing a
  note and clicking Close in the same action; a client-side gate would block that
  submission before the note even reaches the server.
- **Trade-offs:** a manager can click Close without a note on a Critical-risk case and
  get a 422 rather than being stopped by a disabled button earlier. Accepted — the
  alternative duplicates domain logic for marginal UX gain on one field that already
  shows an inline error.
- **In production:** unchanged — this is the correct shape regardless of scale; the
  client should never be the second implementation of a business rule.

---

## 16. RBAC: Auditor and Viewer share an identical, empty permission set

- **Decision:** `PermissionService`'s capability table gives `Auditor` and `Viewer`
  the same (empty) set of allowed mutating actions.
- **Alternatives considered:** inventing a capability difference between them (e.g.
  Auditor can export, Viewer cannot) not specified anywhere in the brief.
- **Why this one:** the proposal only distinguishes "Viewer/Auditor cannot triage or
  close" — it never describes a mutation-capability difference between the two. The
  distinction is read-access/reporting semantics, out of scope here.
- **Trade-offs:** if a real capability difference existed today, this table wouldn't
  show it — nothing currently exercises the difference between the two roles beyond
  their name.
- **In production:** the table already has a row per role to extend — adding an
  Auditor-only capability (e.g. exporting audit trails) later is additive, no
  restructuring.

---

## 17. ESLint/Prettier: attempted, blocked, deprioritized

- **Decision:** did not add lint/format tooling to the repo.
- **Alternatives considered:** a full ESLint 9 flat config + Prettier setup was
  written and dependencies installed.
- **Why not:** a config-protection hook blocked writing `eslint.config.mjs`, even as a
  brand-new file with no existing rules to weaken. Asked the user whether to disable
  the hook or drop it; user said skip.
- **Trade-offs:** real, acknowledged gap — several `eslint-disable` comments exist in
  the codebase referencing rules that never actually run, because no linter is
  configured to read them. Flagged explicitly in the brutal-review pass rather than
  left unmentioned.
- **In production:** first thing any real team would add before merging further work
  — the config is already drafted in this project's history if it needs resurrecting.
