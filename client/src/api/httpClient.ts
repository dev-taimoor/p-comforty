// TODO: thin fetch wrapper. Base URL '/api', attaches current fake role
// header (from features/auth), parses JSON, and turns non-2xx responses
// into typed errors (see ARCHITECTURE.md §12) the UI can branch on —
// e.g. distinguish 422 ClosureBlockedError (show blockers list) from
// generic errors (toast).
export {};
