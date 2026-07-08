# Decisions Log (ADR-lite)

## 2026-07-08: DTOs live in server/src/application/dto, not shared/contracts.ts
- Context: shared/contracts.ts was scaffolded so client and server could import the same wire-format types. Building that properly means shared/ becomes a real npm workspace package (its own package.json, added to root workspaces) so TypeScript's rootDir rules resolve a cross-package import correctly — otherwise tsc errors ("file not under rootDir"), same class of bug already hit once with server/tsconfig.json.
- Decision: define all request/response DTOs once in server/src/application/dto/CaseDto.ts (single source of truth server-side, consumed by services and later the API layer). shared/contracts.ts stays a stub until the client build, at which point its shapes get mirrored by hand.
- Trade-off: a small, deliberate duplication between server DTOs and whatever the client ends up declaring, in exchange for not doing workspace-packaging plumbing that isn't earned yet at this scope. Revisit if the project grows past assessment size — real fix is a proper shared package or generating the client types from the server (OpenAPI, tRPC, etc.).

## 2026-07-08: RBAC roles are ComplianceManager / Auditor / Viewer, with Auditor and Viewer sharing an empty permission set
- Context: proposal names three roles but only distinguishes "Viewer/Auditor cannot triage or close" — it never describes a capability difference between Auditor and Viewer themselves.
- Decision: PermissionService's ROLE_PERMISSIONS table gives both roles an identical empty action set. The distinction between them is read-access/reporting semantics (out of scope for this assessment), not mutation capability.
- Trade-off: if a future requirement needs Auditor-only capabilities (e.g. exporting audit trails), the table already has a row to extend — no restructuring needed, just adding entries to that role's Set.
