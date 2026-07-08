import { Badge } from '@/components/ui/badge';
import { CaseStatus } from '@/api/types';

const VARIANT_BY_STATUS: Record<CaseStatus, 'secondary' | 'warning' | 'success'> = {
  Reported: 'secondary',
  Triaged: 'warning',
  Closed: 'success',
};

export function StatusBadge({ status }: { status: CaseStatus }) {
  return <Badge variant={VARIANT_BY_STATUS[status]}>{status}</Badge>;
}
