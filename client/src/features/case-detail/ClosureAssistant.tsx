import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BlockerList } from '@/components/shared/BlockerList';
import { TextareaField } from '@/components/shared/FormControls';
import { closeCaseSchema, CloseCaseFormValues } from '@/validation/caseSchemas';
import { useCloseCase } from '@/hooks/useCaseMutations';
import { CaseDetailDto } from '@/api/types';

export function ClosureAssistant({ detail, canAct }: { detail: CaseDetailDto; canAct: boolean }) {
  const closeCase = useCloseCase(detail.id);
  const { control, handleSubmit } = useForm<CloseCaseFormValues>({
    resolver: zodResolver(closeCaseSchema),
    defaultValues: { reviewNote: '' },
  });

  if (detail.status === 'Closed') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Closure</CardTitle>
          <CardDescription>
            Closed by {detail.closedBy} on {detail.closedAt && new Date(detail.closedAt).toLocaleString()}
          </CardDescription>
        </CardHeader>
        {detail.reviewNote && (
          <CardContent className="text-sm text-muted-foreground">Review note: {detail.reviewNote}</CardContent>
        )}
      </Card>
    );
  }

  function onSubmit(values: CloseCaseFormValues) {
    closeCase.mutate({ reviewNote: values.reviewNote?.trim() || undefined });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Closure assistant</CardTitle>
        <CardDescription>Whether this case is ready to close, and why not if it's blocked.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <BlockerList canClose={detail.closureEvaluation.canClose} blockers={detail.closureEvaluation.blockers} />

        {detail.status === 'Triaged' && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <TextareaField
              control={control}
              name="reviewNote"
              label={`Review note ${
                detail.closureEvaluation.blockers.some((blocker) =>
                  blocker.toLowerCase().includes('review note'),
                )
                  ? '(required to close this case)'
                  : '(optional)'
              }`}
              placeholder="Reviewed with site manager, corrective action confirmed complete."
              disabled={!canAct}
            />
            {closeCase.isError && (
              <p role="alert" className="text-sm text-destructive">
                {closeCase.error.message}
              </p>
            )}
            <Button
              type="submit"
              disabled={!canAct || closeCase.isPending || !detail.closureEvaluation.canClose}
            >
              {closeCase.isPending ? 'Closing…' : 'Close case'}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
