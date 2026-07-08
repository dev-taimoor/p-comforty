import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, FileWarning } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { DecisionPanel } from './DecisionPanel';
import { ClosureAssistant } from './ClosureAssistant';
import { Timeline } from './Timeline';
import { AuditTrail } from './AuditTrail';
import { useCase } from '@/hooks/useCase';
import { useAuditTrail } from '@/hooks/useAuditTrail';
import { useAuth } from '@/features/auth/useAuth';

/**
 * Composes Decision Panel, Closure Assistant, Timeline, and Audit as tabs
 * within one route rather than four separate pages — see
 * FRONTEND_ARCHITECTURE.md §1. One CaseDetailDto fetch (plus one audit
 * fetch) serves all four tabs.
 */
export function CaseDetailPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const { canAct } = useAuth();
  const { data: detail, isLoading, isError, error } = useCase(caseId);
  const { data: auditEntries } = useAuditTrail(caseId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !detail) {
    return (
      <EmptyState
        icon={FileWarning}
        title="Case not found"
        description={error?.message ?? 'This case could not be loaded.'}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/cases"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to cases
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{detail.title}</h1>
          <StatusBadge status={detail.status} />
          <RiskBadge riskLevel={detail.riskLevel} />
        </div>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{detail.description}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Reported by {detail.reportedBy} on {new Date(detail.reportedAt).toLocaleString()}
        </p>
      </div>

      <Tabs defaultValue="decisions">
        <TabsList>
          <TabsTrigger value="decisions">Decisions &amp; Closure</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="audit">Audit Log</TabsTrigger>
        </TabsList>

        <TabsContent value="decisions" className="space-y-4">
          <DecisionPanel detail={detail} canAct={canAct} />
          <ClosureAssistant detail={detail} canAct={canAct} />
        </TabsContent>

        <TabsContent value="timeline">
          <Timeline entries={auditEntries ?? []} />
        </TabsContent>

        <TabsContent value="audit">
          <AuditTrail entries={auditEntries ?? []} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
