// TODO: CaseController — thin HTTP handlers only.
// list(req, res, next), detail(req, res, next), triage(req, res, next),
// recordInvestigation(...), recordCorrectiveAction(...), close(...).
// Each handler: validate shape (via validators) -> call application service
// -> map result to DTO -> res.json(). No try/catch for business errors —
// let them propagate to errorHandler middleware.
export {};
