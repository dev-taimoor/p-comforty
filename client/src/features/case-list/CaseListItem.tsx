import { Link } from 'react-router-dom';
import { TableCell, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { CaseSummaryDto } from '@/api/types';

export function CaseListItem({ caseSummary }: { caseSummary: CaseSummaryDto }) {
  return (
    <TableRow>
      <TableCell className="font-medium">
        <Link
          to={`/cases/${caseSummary.id}`}
          className="hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded"
        >
          {caseSummary.title}
        </Link>
      </TableCell>
      <TableCell>
        <StatusBadge status={caseSummary.status} />
      </TableCell>
      <TableCell>
        <RiskBadge riskLevel={caseSummary.riskLevel} />
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {new Date(caseSummary.reportedAt).toLocaleDateString()}
      </TableCell>
    </TableRow>
  );
}
