import { AlertTriangle, CheckCircle2 } from 'lucide-react';

/**
 * Renders the proposal's exact closure-helper format: "This case cannot be
 * closed because: <blockers>". Used by ClosureAssistant and, potentially,
 * a future Dashboard "attention needed" preview — kept here (not inside
 * case-detail) so it isn't accidentally coupled to that feature only.
 */
export function BlockerList({ canClose, blockers }: { canClose: boolean; blockers: string[] }) {
  if (canClose) {
    return (
      <div className="flex items-center gap-2 text-sm text-success" role="status">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        <span>This case is ready to close.</span>
      </div>
    );
  }

  return (
    <div role="status" className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium text-warning">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        <span>This case cannot be closed because:</span>
      </div>
      <ul className="ml-6 list-disc space-y-1 text-sm text-muted-foreground">
        {blockers.map((blocker) => (
          <li key={blocker}>{blocker}</li>
        ))}
      </ul>
    </div>
  );
}
