// TODO: CaseRepository interface (consumer-owned port):
// findById(id): Promise<Case | null>
// findAll(): Promise<Case[]>
// save(caseEntity): Promise<void>
// Implemented by infrastructure/repositories/InMemoryCaseRepository.ts (and
// later a Mongo adapter — see ARCHITECTURE.md §16).
export {};
