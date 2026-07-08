import { FileText, ClipboardCheck, Search, Wrench, MessageSquare, Lock, CircleDot } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/shared/EmptyState';
import { AuditEntryDto, AuditAction } from '@/api/types';

/**
 * Typed as Record<AuditAction, ...>, not Record<string, ...> — if the
 * server ever adds a new AuditAction, this map fails to compile until an
 * icon is chosen for it, instead of silently falling back to CircleDot
 * forever.
 */
const ICON_BY_ACTION: Record<AuditAction, typeof FileText> = {
  CaseReported: FileText,
  CaseTriaged: ClipboardCheck,
  InvestigationOutcomeRecorded: Search,
  CorrectiveActionStatusUpdated: Wrench,
  ReviewNoteRecorded: MessageSquare,
  CaseClosed: Lock,
};

/**
 * A narrative reading of the same audit entries AuditTrail renders as a
 * literal table (see FRONTEND_ARCHITECTURE.md §2) — built for quickly
 * scanning "what happened to this case," not for the unmassaged record.
 */
export function Timeline({ entries }: { entries: AuditEntryDto[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Timeline</CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <EmptyState icon={CircleDot} title="No history yet" />
        ) : (
          <ol className="space-y-4">
            {entries.map((entry, index) => {
              const Icon = ICON_BY_ACTION[entry.action] ?? CircleDot;
              return (
                <li key={entry.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    {index < entries.length - 1 && <span className="mt-1 w-px flex-1 bg-border" aria-hidden="true" />}
                  </div>
                  <div className="pb-4">
                    <p className="text-sm font-medium">{entry.summary}</p>
                    <p className="text-xs text-muted-foreground">
                      {entry.performedBy} · {new Date(entry.performedAt).toLocaleString()}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
