import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BlockerList } from '@/components/shared/BlockerList';
import { useCloseCase } from '@/hooks/useCaseMutations';
import { CaseDetailDto } from '@/api/types';

export function ClosureAssistant({ detail, canAct }: { detail: CaseDetailDto; canAct: boolean }) {
  const [reviewNote, setReviewNote] = useState('');
  const closeCase = useCloseCase(detail.id);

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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Closure assistant</CardTitle>
        <CardDescription>Whether this case is ready to close, and why not if it's blocked.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <BlockerList canClose={detail.closureEvaluation.canClose} blockers={detail.closureEvaluation.blockers} />

        {detail.status === 'Triaged' && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="review-note">Review note {detail.riskLevel === 'High' || detail.riskLevel === 'Critical' ? '(required for this risk level)' : '(optional)'}</Label>
              <Textarea
                id="review-note"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                disabled={!canAct}
                placeholder="Reviewed with site manager, corrective action confirmed complete."
              />
            </div>
            {closeCase.isError && (
              <p role="alert" className="text-sm text-destructive">
                {closeCase.error.message}
              </p>
            )}
            <Button
              disabled={!canAct || closeCase.isPending}
              onClick={() => closeCase.mutate({ reviewNote: reviewNote.trim() || undefined })}
            >
              {closeCase.isPending ? 'Closing…' : 'Close case'}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
