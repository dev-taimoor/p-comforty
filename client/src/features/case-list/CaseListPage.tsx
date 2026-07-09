import { useState } from 'react';
import { FolderOpen, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/shared/EmptyState';
import { CaseListItem } from './CaseListItem';
import { CreateCaseForm } from './CreateCaseForm';
import { useCases } from '@/hooks/useCases';
import { useAuth } from '@/features/auth/useAuth';

export function CaseListPage() {
  const { data: cases, isLoading, isError, error } = useCases();
  const { canAct } = useAuth();
  const [showCreateForm, setShowCreateForm] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cases</h1>
          <p className="text-sm text-muted-foreground">All reported compliance cases.</p>
        </div>
        {canAct && (
          <Button onClick={() => setShowCreateForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            {showCreateForm ? 'Cancel' : 'New case'}
          </Button>
        )}
      </div>

      {showCreateForm && <CreateCaseForm onCreated={() => setShowCreateForm(false)} />}

      {isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}

      {isError && (
        <p role="alert" className="text-sm text-destructive">
          Couldn't load cases: {error.message}
        </p>
      )}

      {!showCreateForm && cases && cases.length === 0 && (
        <EmptyState icon={FolderOpen} title="No cases yet" description="Reported cases will appear here." />
      )}

      {!showCreateForm && cases && cases.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Risk</TableHead>
              <TableHead>Reported</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cases.map((c) => (
              <CaseListItem key={c.id} caseSummary={c} />
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
