import { useQuery } from '@tanstack/react-query';
import { casesApi } from '@/api/casesApi';

/**
 * Separate query key from useCase — the audit trail is a distinct resource
 * with different change frequency (a case's status changes rarely; its
 * trail only grows), fetched from its own endpoint.
 */
export function useAuditTrail(caseId: string | undefined) {
  return useQuery({
    queryKey: ['cases', caseId, 'audit'],
    queryFn: () => casesApi.getAuditTrail(caseId as string),
    enabled: Boolean(caseId),
  });
}
