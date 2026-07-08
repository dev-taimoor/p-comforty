// TODO: TriageService.recordTriage(caseId, user, input):
// load case via CaseRepository -> case.applyTriage(decision, user.role)
// -> repository.save() -> AuditService records 'triaged' entry -> return
// updated Case + fresh ClosureEvaluation.
// No business-rule conditionals here — delegate to domain.
export {};
