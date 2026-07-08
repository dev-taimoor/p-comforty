// TODO: shared DTO + enum types imported by both client and server.
// Keep this file framework-free (no Express, no React types).
//
// Belongs here:
// - CaseStatus, RiskLevel string union types (mirrors server/src/domain/case enums)
// - CaseSummaryDto (list view shape)
// - CaseDetailDto (detail view shape, incl. closureEvaluation + auditTrail)
// - TriageRequestDto / InvestigationRequestDto / CorrectiveActionRequestDto
// - ClosureEvaluationDto { canClose: boolean; blockers: string[] }
// - ApiErrorDto { error: { code: string; message: string; details?: unknown } }
export {};
