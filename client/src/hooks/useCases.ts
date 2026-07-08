import { useQuery } from '@tanstack/react-query';
import { casesApi } from '@/api/casesApi';

export function useCases() {
  return useQuery({
    queryKey: ['cases'],
    queryFn: casesApi.list,
  });
}
