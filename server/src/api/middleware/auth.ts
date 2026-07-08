// TODO: fake-identity middleware. Reads e.g. x-user-role header (or a fixed
// dev default), attaches req.user = { id, name, role }. Real login is
// explicitly out of scope (see ARCHITECTURE.md §10) — this only needs to
// produce a believable identity for authorization checks downstream.
export {};
