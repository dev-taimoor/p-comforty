// TODO: single Express error-handling middleware. Pattern-matches on
// DomainError subclass -> HTTP status + { error: { code, message, details? } }
// response shape (see ARCHITECTURE.md §12). Unknown errors -> log with stack,
// generic 500, never leak internals to client.
export {};
