import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { CaseSummaryDto } from '@/api/types';

const RISK_RANK: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

/**
 * "Needs attention" = still open AND (not yet triaged, or triaged
 * high/critical risk) — a lightweight heuristic computed from fields
 * CaseSummaryDto already has. This intentionally does NOT call the
 * closure-helper endpoint per case (that would be N extra requests for a
 * dashboard glance); it's a fast first pass, not a substitute for opening
 * a case to see its real closure blockers.
 */
export function AttentionNeededList({ cases }: { cases: CaseSummaryDto[] }) {
  const needsAttention = cases
    .filter(
      (c) =>
        c.status !== 'Closed' &&
        (c.status === 'Reported' || c.riskLevel === 'High' || c.riskLevel === 'Critical'),
    )
    .sort((a, b) => (RISK_RANK[a.riskLevel ?? ''] ?? 4) - (RISK_RANK[b.riskLevel ?? ''] ?? 4));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Needs attention</CardTitle>
      </CardHeader>
      <CardContent>
        {needsAttention.length === 0 ? (
          <EmptyState icon={CheckCircle2} title="Nothing urgent" description="No open case needs immediate review." />
        ) : (
          <ul className="divide-y">
            {needsAttention.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/cases/${c.id}`}
                  className="-mx-3 flex items-center justify-between gap-4 rounded-md px-3 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.title}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge status={c.status} />
                      <RiskBadge riskLevel={c.riskLevel} />
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
