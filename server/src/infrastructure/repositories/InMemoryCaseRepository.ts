// TODO: InMemoryCaseRepository implements CaseRepository.
// Backing store: Map<string, Case>. Return DEFENSIVE CLONES on read so
// callers can't mutate stored state by reference and bypass entity
// invariants. No business logic here — pure storage.
export {};
