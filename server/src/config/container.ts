// TODO: composition root / manual DI wiring.
// - instantiate InMemoryCaseRepository, InMemoryAuditRepository
// - assemble ClosureRuleEngine with the full rule list (import each rule
//   from domain/rules/rules/*)
// - instantiate services (TriageService, ClosureService, CaseQueryService,
//   AuditService) wired with the above
// - export a single `container` object consumed by CaseController
// This is the ONLY file that should change when swapping in Mongo later.
export {};
