import { ScrollText } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { EmptyState } from '@/components/shared/EmptyState';
import { AuditEntryDto } from '@/api/types';

/**
 * The literal compliance record — action code, actor, exact timestamp —
 * for an Auditor who needs the unmassaged log, not Timeline's narrative
 * interpretation of the same data.
 */
export function AuditTrail({ entries }: { entries: AuditEntryDto[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit log</CardTitle>
        <CardDescription>Immutable, append-only record of every decision on this case.</CardDescription>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <EmptyState icon={ScrollText} title="No audit entries yet" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Performed by</TableHead>
                <TableHead>Performed at</TableHead>
                <TableHead>Summary</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-mono text-xs">{entry.action}</TableCell>
                  <TableCell>{entry.performedBy}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(entry.performedAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-sm">{entry.summary}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
