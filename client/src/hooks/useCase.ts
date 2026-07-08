import { useQuery } from '@tanstack/react-query';
import { casesApi } from '@/api/casesApi';

export function useCase(caseId: string | undefined) {
  return useQuery({
    queryKey: ['cases', caseId],
    queryFn: () => casesApi.getDetail(caseId as string),
    enabled: Boolean(caseId),
  });
}
