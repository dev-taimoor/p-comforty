import { Badge } from '@/components/ui/badge';
import { RiskLevel } from '@/api/types';

const VARIANT_BY_RISK: Record<RiskLevel, 'secondary' | 'warning' | 'destructive'> = {
  Low: 'secondary',
  Medium: 'secondary',
  High: 'warning',
  Critical: 'destructive',
};

export function RiskBadge({ riskLevel }: { riskLevel: RiskLevel | null }) {
  if (!riskLevel) {
    return <Badge variant="outline">Not yet triaged</Badge>;
  }
  return <Badge variant={VARIANT_BY_RISK[riskLevel]}>{riskLevel} risk</Badge>;
}
