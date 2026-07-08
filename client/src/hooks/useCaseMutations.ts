import { useMutation, useQueryClient } from '@tanstack/react-query';
import { casesApi } from '@/api/casesApi';
import {
  CreateCaseInput,
  TriageInput,
  InvestigationInput,
  CorrectiveActionInput,
  CloseCaseInput,
} from '@/api/types';

/**
 * Every mutation invalidates rather than manually patching the cache, and
 * refetches from the server afterward. Deliberately not optimistic:
 * triage/close responses come from a rules engine that can reject the
 * request (ClosureBlockedError), so "optimistic" would mean guessing
 * whether a business rule will pass before knowing — not worth it for a
 * handful of low-frequency, high-consequence actions.
 */
export function useCreateCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCaseInput) => casesApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
  });
}

export function useSubmitTriage(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TriageInput) => casesApi.triage(caseId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases', caseId] });
      queryClient.invalidateQueries({ queryKey: ['cases', caseId, 'audit'] });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
  });
}

export function useRecordInvestigation(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: InvestigationInput) => casesApi.recordInvestigation(caseId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases', caseId] });
      queryClient.invalidateQueries({ queryKey: ['cases', caseId, 'audit'] });
    },
  });
}

export function useUpdateCorrectiveAction(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CorrectiveActionInput) => casesApi.recordCorrectiveAction(caseId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases', caseId] });
      queryClient.invalidateQueries({ queryKey: ['cases', caseId, 'audit'] });
    },
  });
}

export function useCloseCase(caseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CloseCaseInput) => casesApi.close(caseId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cases', caseId] });
      queryClient.invalidateQueries({ queryKey: ['cases', caseId, 'audit'] });
      queryClient.invalidateQueries({ queryKey: ['cases'] });
    },
  });
}
