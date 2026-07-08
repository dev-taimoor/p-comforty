import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CaseSummaryDto } from '@/api/types';

export function StatusSummaryCards({ cases }: { cases: CaseSummaryDto[] }) {
  const reported = cases.filter((c) => c.status === 'Reported').length;
  const triaged = cases.filter((c) => c.status === 'Triaged').length;
  const closed = cases.filter((c) => c.status === 'Closed').length;
  const highOrCritical = cases.filter(
    (c) => c.status !== 'Closed' && (c.riskLevel === 'High' || c.riskLevel === 'Critical'),
  ).length;

  const cards = [
    { label: 'Awaiting triage', value: reported },
    { label: 'Triaged, open', value: triaged },
    { label: 'High / critical risk (open)', value: highOrCritical },
    { label: 'Closed', value: closed },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{card.label}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">{card.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
