// TODO: hook exposing current fake identity + role (Manager | Viewer) and a
// setRole() to switch it (dev/demo convenience only — see ARCHITECTURE.md
// §10, this is UX not security). Likely backed by React state + localStorage,
// read by httpClient to attach the role header.
export {};
