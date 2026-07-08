// TODO: AuditService — single place that constructs AuditEntry records.
// recordTriage/recordClosure/recordInvestigation/recordCorrectiveAction
// helper methods, each building a consistent AuditEntry shape and calling
// AuditRepository.append(). Every mutating service should go through here
// rather than constructing audit rows ad hoc.
export {};
