import { httpClient } from './httpClient';
import {
  CaseSummaryDto,
  CaseDetailDto,
  AuditEntryDto,
  ClosureEvaluationDto,
  CreateCaseInput,
  TriageInput,
  InvestigationInput,
  CorrectiveActionInput,
  CloseCaseInput,
} from './types';

export const casesApi = {
  list: () => httpClient.get<CaseSummaryDto[]>('/cases'),
  create: (input: CreateCaseInput) => httpClient.post<CaseSummaryDto>('/cases', input),
  getDetail: (caseId: string) => httpClient.get<CaseDetailDto>(`/cases/${caseId}`),
  triage: (caseId: string, input: TriageInput) =>
    httpClient.post<CaseDetailDto>(`/cases/${caseId}/triage`, input),
  close: (caseId: string, input: CloseCaseInput) =>
    httpClient.post<CaseDetailDto>(`/cases/${caseId}/close`, input),
  recordInvestigation: (caseId: string, input: InvestigationInput) =>
    httpClient.patch<CaseDetailDto>(`/cases/${caseId}/investigation`, input),
  recordCorrectiveAction: (caseId: string, input: CorrectiveActionInput) =>
    httpClient.patch<CaseDetailDto>(`/cases/${caseId}/corrective-action`, input),
  getAuditTrail: (caseId: string) => httpClient.get<AuditEntryDto[]>(`/cases/${caseId}/audit`),
  getClosureEvaluation: (caseId: string) =>
    httpClient.get<ClosureEvaluationDto>(`/cases/${caseId}/closure-helper`),
};
