# Frontend Architecture — Compliance Case Triage Workbench

Status: proposed, awaiting approval. No client code written yet.

## 0. What the backend already constrains

The API is fixed (Phases 5-9, already implemented and tested): 8 REST endpoints under
`/api/cases`, DTOs (`CaseSummaryDto`, `CaseDetailDto`, `AuditEntryDto`,
`ClosureEvaluationDto`), and a fake-identity model (`x-user-role` header, no real login,
three roles: `ComplianceManager`, `Auditor`, `Viewer`). `CaseDetailDto` already embeds
`closureEvaluation` inline — the client never needs a second round trip to ask "can this
close." Every design decision below follows from those shapes; nothing here invents a
client-side model that doesn't map to what the server actually returns.

## 1. Routes / Pages

```
/            DashboardPage
/cases       CaseListPage
/cases/:id   CaseDetailPage
```

Only three routes, not one route per Phase 11 "page" name. `Timeline`, `Audit`,
`Closure Assistant`, and `Decision Panel` are **sections composed inside
CaseDetailPage**, not separate URLs. Reasoning: the proposal's required flow is "open a
case detail view" (singular) — a Compliance Manager reviewing a case wants triage
status, closure readiness, and history all visible together, not spread across four
navigations. Splitting them into routes would also mean re-fetching the case on every
tab switch for no benefit, since `CaseDetailDto` already carries everything those four
sections need in one response.

- **DashboardPage** (`/`): summary counts by status/risk + a short "needs attention"
  list (open high/critical-risk cases, or cases blocked on a missing investigation
  outcome). Exists because the proposal's persona is a Compliance Manager triaging a
  queue, not staring at a flat table — a landing page answering "what needs me right
  now" is the actual job, and `CaseListPage` alone doesn't answer that.
- **CaseListPage** (`/cases`): the full, unfiltered-by-default list — this is where
  `Viewer`/`Auditor` roles land, since they can't act on anything but still need to see
  everything.
- **CaseDetailPage** (`/cases/:id`): composes `DecisionPanel`, `ClosureAssistant`,
  `Timeline`, `AuditTrail` as sections (plain stacked sections or tabs — a UI-polish
  decision, not an architecture one; either way they share one fetched `CaseDetailDto`
  plus one separate audit-trail fetch).

## 2. Features (folder-per-feature, already scaffolded)

```
features/
  dashboard/     DashboardPage, StatusSummaryCards, AttentionNeededList
  case-list/     CaseListPage, CaseListItem
  case-detail/   CaseDetailPage, DecisionPanel, ClosureAssistant, Timeline, AuditTrail
  auth/          RoleSwitcher, useAuth
```

One feature = one page-family + everything only that page-family needs. Reused
building blocks (badges, empty states) do NOT live inside a feature folder — see §4.
This is the same discipline as the backend's layering: don't let a component become a
kitchen-sink import target for unrelated pages.

### `DecisionPanel` (case-detail)
The renamed, expanded `TriageForm`: risk-factor inputs (injury / hazard / repeat
incident — the three booleans `calculateRiskLevel` actually consumes), the
requires-investigation / requires-corrective-action flags, and — once a case is
triaged — the investigation-outcome and corrective-action-status controls. Grouped
into one component (not three separate ones) because they're all "the decisions a
Compliance Manager is currently allowed to make on this case," and which of them is
active/visible depends on the same piece of state (case status + triage decision) —
splitting them into siblings would mean duplicating that visibility logic three times.

### `ClosureAssistant` (case-detail)
Renders `closureEvaluation.canClose`/`blockers` directly from the already-fetched
`CaseDetailDto` — no separate `/closure-helper` fetch needed for this view (that
endpoint exists for API completeness per Phase 8's explicit route list, and is
available as its own hook, §4, for any future caller that wants closure status without
the rest of the case). Shows the proposal's literal example format ("This case cannot
be closed because: ...") plus the review-note field and the close button, disabled
unless `canClose && role === 'ComplianceManager'`.

### `Timeline` vs `AuditTrail` — two views of the same data, deliberately
Both read the same audit entries. They exist as separate components because they
serve different questions:
- **Timeline**: "what happened to this case, in plain language" — a vertical
  narrative (Reported → Triaged as Critical → Review note added → Closed), built for
  a Compliance Manager scanning case history quickly.
- **AuditTrail**: "show me the literal compliance record" — a plain table (action
  code, actor, exact timestamp), built for an Auditor who needs the unmassaged record,
  not a narrative interpretation of it.

Rendering the same data two ways is cheap (both are pure functions over
`AuditEntryDto[]`) and avoids forcing one format to serve two audiences with different
actual needs — the alternative (one generic list trying to be both) tends to satisfy
neither well.

## 3. Shared components (`components/shared`, new — not yet in scaffold)

```
components/shared/
  StatusBadge.tsx     CaseStatus -> colored badge
  RiskBadge.tsx        RiskLevel -> colored badge
  BlockerList.tsx       string[] -> formatted "why blocked" list
  EmptyState.tsx        generic empty/zero-state panel
```

These are used by 2+ features (`StatusBadge`/`RiskBadge` appear on the Dashboard, the
list, and the detail header; `BlockerList` appears in `ClosureAssistant` and possibly a
Dashboard "attention needed" preview) — a single place mapping a domain enum to a
color/label means "Critical" is visually identical everywhere, permanently, instead of
drifting between an inline `bg-red-500` in one file and a different red in another six
months from now. `components/ui` (already scaffolded) stays reserved for shadcn's own
generated primitives (`Button`, `Card`, `Badge`, ...); `components/shared` is for
composed, domain-aware components built on top of those primitives.

## 4. Hooks / React Query strategy

```
hooks/
  useCases.ts             list query             key: ['cases']
  useCase.ts               detail query            key: ['cases', id]
  useAuditTrail.ts         audit query             key: ['cases', id, 'audit']
  useClosureEvaluation.ts  closure-helper query    key: ['cases', id, 'closure']  (rarely used directly, see below)
  useCaseMutations.ts      all 5 mutations, colocated
```

- **Separate query keys per endpoint**, not one mega-object — `CaseDetailDto` and the
  audit trail are genuinely different resources with different change frequency (a
  case's status changes rarely; its audit trail only grows), so they're cached and
  invalidated independently.
- **`useClosureEvaluation` exists but `ClosureAssistant` won't call it** in the normal
  flow, since `CaseDetailDto.closureEvaluation` already has the same data with zero
  extra requests. The hook stays available for any future surface that wants "can this
  close" in isolation (e.g. a lightweight badge on `CaseListPage` without fetching full
  detail per row) — built once, used where it earns its keep.
- **Mutations invalidate, not manually patch cache.** Every mutation (`useSubmitTriage`,
  `useCloseCase`, `useRecordInvestigation`, `useUpdateCorrectiveAction`,
  `useCreateCase`) invalidates `['cases', id]` (and `['cases']` for anything that
  changes status/risk, which the list displays) on success, then refetches from the
  server. This is a deliberate choice over optimistic updates for every mutation — see
  the React Query implementation phase for the tradeoff; the short version is that
  closure/triage responses come back from a rules engine that can reject the request,
  so "optimistic" would mean guessing whether a business rule will allow it before
  knowing.
- **No Redux/Zustand/global store.** All server data lives in the React Query cache.
  The only client-only state is "which fake role am I acting as" (`useAuth`, a few
  bytes in `localStorage`) and per-form state (owned by React Hook Form, not global).
  Introducing a state library here would manage data that already has a perfectly good
  owner (the query cache) — the kind of abstraction that isn't earned by this app's
  actual complexity.

## 5. API layer

```
api/
  httpClient.ts   fetch wrapper: attaches x-user-role/x-user-id, parses JSON,
                  throws a typed ApiError { code, message, details?, correlationId? }
                  on non-2xx (mirrors the server's error response shape exactly)
  casesApi.ts     one function per endpoint, typed against hand-mirrored DTOs
```

DTOs are hand-mirrored from the server's `CaseDto.ts`, not imported across the
workspace boundary — this was already decided and logged in `decisions.md` during the
service-layer phase (making `shared/` a real npm workspace package wasn't earned at
this scope). The client-side copies are small, stable, and this is the point where
that earlier trade-off actually gets paid — a known, accepted cost, not a new one.

`httpClient` is the only place that knows the wire error format, so every hook/mutation
above it deals in typed `ApiError` instances, never raw `fetch` `Response` objects.

## 6. Forms (React Hook Form + Zod, implemented in Phase 13)

| Form | Where | Fields |
|---|---|---|
| `CreateCaseForm` | Dashboard / CaseListPage | title, description, reportedBy |
| Triage sub-form | `DecisionPanel` | hasInjury, hazardPresent, isRepeatIncident, requiresInvestigation, requiresCorrectiveAction, notes |
| Investigation outcome | `DecisionPanel` | outcome (Cleared / ConfirmedIssue) |
| Corrective action status | `DecisionPanel` | status (Open / Completed) |
| Close case | `ClosureAssistant` | reviewNote (optional) |

Each form's Zod schema is a **client-side, UX-only mirror** of the corresponding
server validator (`api/validators/caseValidators.ts`) — same pattern already
established for DTOs: structurally kept in sync by hand, server remains the actual
source of truth, client validation exists purely for fast inline feedback before a
round trip.

`CreateCaseForm` is included even though it wasn't in the original Phase 8 route list,
for the same reason `POST /cases` was added to the backend in Phase 8: without a form
calling it, the endpoint (and the whole `CaseService.createCase` path, tested in Phase
9) would be unreachable from the UI.

## 7. Role-awareness (UX only, never the real gate)

`useAuth`/`RoleSwitcher` let the reviewer switch between the three fake identities to
see the UI adapt: `DecisionPanel` and `ClosureAssistant` controls are disabled/hidden
for `Viewer`/`Auditor`. This is presentation only — exactly per the backend's defense-
in-depth design (Phase 6), the real gate is `PermissionService.assertCan` on the
server, and the UI must never be the only thing standing between a Viewer and a
mutating action. If the UI's role check has a bug, the API still rejects the request.

## Summary

Nothing above introduces a concept the backend doesn't already have a DTO or endpoint
for. Three routes instead of seven "pages," because the proposal's actual user story is
one focused case-review screen, not a multi-page wizard. One shared-components layer to
stop badge/color logic from drifting. React Query as the only state manager, because
this app's client-only state easily fits in one small hook and a form library — adding
a global store would be solving a problem this app doesn't have.
