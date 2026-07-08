// TODO: service-level tests using the real InMemoryCaseRepository as test
// double (no separate mock needed):
// - recordTriage moves case to correct status + creates audit entry
// - Viewer role cannot triage (AuthorizationError)
// - triage on closed case throws InvalidStateError
export {};
