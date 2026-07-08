import { Skeleton } from '@/components/ui/skeleton';
import { StatusSummaryCards } from './StatusSummaryCards';
import { AttentionNeededList } from './AttentionNeededList';
import { useCases } from '@/hooks/useCases';

export function DashboardPage() {
  const { data: cases, isLoading, isError, error } = useCases();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Compliance case overview.</p>
      </div>

      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {['awaiting-triage', 'triaged-open', 'high-critical-risk', 'closed'].map((label) => (
            <Skeleton key={label} className="h-24 w-full" />
          ))}
        </div>
      )}

      {isError && (
        <p role="alert" className="text-sm text-destructive">
          Couldn't load cases: {error.message}
        </p>
      )}

      {cases && (
        <>
          <StatusSummaryCards cases={cases} />
          <AttentionNeededList cases={cases} />
        </>
      )}
    </div>
  );
}
