// TODO: ClosureService:
// - evaluateClosure(caseId): pure read via ClosureRuleEngine, no persistence.
// - closeCase(caseId, user): re-evaluate, throw if blocked, else case.close()
//   -> repository.save() -> AuditService records 'closed' entry.
export {};
