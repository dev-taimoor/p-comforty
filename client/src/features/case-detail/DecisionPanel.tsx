import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  useSubmitTriage,
  useRecordInvestigation,
  useUpdateCorrectiveAction,
} from '@/hooks/useCaseMutations';
import { CaseDetailDto, InvestigationOutcome, CorrectiveActionStatus } from '@/api/types';

/**
 * Triage, investigation-outcome, and corrective-action-status controls are
 * grouped in one component (not three siblings) because all three depend
 * on the same piece of state — case status + triage decision — to decide
 * which of them is currently actionable. Splitting them would mean
 * duplicating that visibility logic three times (see
 * FRONTEND_ARCHITECTURE.md §2).
 */
export function DecisionPanel({ detail, canAct }: { detail: CaseDetailDto; canAct: boolean }) {
  if (detail.status === 'Closed') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Decisions</CardTitle>
          <CardDescription>This case is closed and can no longer be edited.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {detail.status === 'Reported' && <TriageSection caseId={detail.id} canAct={canAct} />}
      {detail.status === 'Triaged' && detail.triageDecision && (
        <>
          <TriageSummary detail={detail} />
          {detail.triageDecision.requiresInvestigation && !detail.investigationOutcome && (
            <InvestigationSection caseId={detail.id} canAct={canAct} />
          )}
          {detail.triageDecision.requiresCorrectiveAction && detail.correctiveActionStatus !== 'Completed' && (
            <CorrectiveActionSection
              caseId={detail.id}
              canAct={canAct}
              currentStatus={detail.correctiveActionStatus}
            />
          )}
        </>
      )}
    </div>
  );
}

function TriageSummary({ detail }: { detail: CaseDetailDto }) {
  const decision = detail.triageDecision!;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Triage decision</CardTitle>
        <CardDescription>
          Recorded by {decision.decidedBy} on {new Date(decision.decidedAt).toLocaleString()}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
        <p>Injury reported: <span className="font-medium">{decision.hasInjury ? 'Yes' : 'No'}</span></p>
        <p>Hazard present: <span className="font-medium">{decision.hazardPresent ? 'Yes' : 'No'}</span></p>
        <p>Repeat incident: <span className="font-medium">{decision.isRepeatIncident ? 'Yes' : 'No'}</span></p>
        <p>Requires investigation: <span className="font-medium">{decision.requiresInvestigation ? 'Yes' : 'No'}</span></p>
        <p>Requires corrective action: <span className="font-medium">{decision.requiresCorrectiveAction ? 'Yes' : 'No'}</span></p>
        {decision.notes && <p className="sm:col-span-2 text-muted-foreground">Notes: {decision.notes}</p>}
      </CardContent>
    </Card>
  );
}

function TriageSection({ caseId, canAct }: { caseId: string; canAct: boolean }) {
  const [hasInjury, setHasInjury] = useState(false);
  const [hazardPresent, setHazardPresent] = useState(false);
  const [isRepeatIncident, setIsRepeatIncident] = useState(false);
  const [requiresInvestigation, setRequiresInvestigation] = useState(false);
  const [requiresCorrectiveAction, setRequiresCorrectiveAction] = useState(false);
  const [notes, setNotes] = useState('');
  const submitTriage = useSubmitTriage(caseId);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    submitTriage.mutate({
      hasInjury,
      hazardPresent,
      isRepeatIncident,
      requiresInvestigation,
      requiresCorrectiveAction,
      notes: notes.trim() || undefined,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Triage this case</CardTitle>
        <CardDescription>Risk level is calculated automatically from the factors below.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <CheckboxField id="hasInjury" label="Injury reported" checked={hasInjury} onChange={setHasInjury} disabled={!canAct} />
            <CheckboxField id="hazardPresent" label="Hazard present" checked={hazardPresent} onChange={setHazardPresent} disabled={!canAct} />
            <CheckboxField id="isRepeatIncident" label="Repeat incident" checked={isRepeatIncident} onChange={setIsRepeatIncident} disabled={!canAct} />
          </div>
          <Separator />
          <div className="grid gap-3 sm:grid-cols-2">
            <CheckboxField
              id="requiresInvestigation"
              label="Requires investigation"
              checked={requiresInvestigation}
              onChange={setRequiresInvestigation}
              disabled={!canAct}
            />
            <CheckboxField
              id="requiresCorrectiveAction"
              label="Requires corrective action"
              checked={requiresCorrectiveAction}
              onChange={setRequiresCorrectiveAction}
              disabled={!canAct}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="triage-notes">Notes (optional)</Label>
            <Textarea
              id="triage-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={!canAct}
              placeholder="Any context for this triage decision"
            />
          </div>
          {submitTriage.isError && (
            <p role="alert" className="text-sm text-destructive">
              {submitTriage.error.message}
            </p>
          )}
          <Button type="submit" disabled={!canAct || submitTriage.isPending}>
            {submitTriage.isPending ? 'Recording…' : 'Record triage'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function CheckboxField({
  id,
  label,
  checked,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} disabled={disabled} />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
    </div>
  );
}

function InvestigationSection({ caseId, canAct }: { caseId: string; canAct: boolean }) {
  const [outcome, setOutcome] = useState<InvestigationOutcome | ''>('');
  const recordInvestigation = useRecordInvestigation(caseId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Investigation outcome</CardTitle>
        <CardDescription>This case was flagged as requiring an investigation.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="investigation-outcome">Outcome</Label>
          <Select
            value={outcome}
            onValueChange={(value) => setOutcome(value as InvestigationOutcome)}
            disabled={!canAct}
          >
            <SelectTrigger id="investigation-outcome" className="w-48">
              <SelectValue placeholder="Select outcome" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Cleared">Cleared</SelectItem>
              <SelectItem value="ConfirmedIssue">Confirmed issue</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          disabled={!canAct || !outcome || recordInvestigation.isPending}
          onClick={() => outcome && recordInvestigation.mutate({ outcome })}
        >
          {recordInvestigation.isPending ? 'Saving…' : 'Save outcome'}
        </Button>
        {recordInvestigation.isError && (
          <p role="alert" className="w-full text-sm text-destructive">
            {recordInvestigation.error.message}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function CorrectiveActionSection({
  caseId,
  canAct,
  currentStatus,
}: {
  caseId: string;
  canAct: boolean;
  currentStatus: CorrectiveActionStatus | null;
}) {
  const [status, setStatus] = useState<CorrectiveActionStatus>(currentStatus ?? 'Open');
  const updateCorrectiveAction = useUpdateCorrectiveAction(caseId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Corrective action</CardTitle>
        <CardDescription>This case was flagged as requiring corrective action.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="corrective-action-status">Status</Label>
          <Select value={status} onValueChange={(value) => setStatus(value as CorrectiveActionStatus)} disabled={!canAct}>
            <SelectTrigger id="corrective-action-status" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Open">Open</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          disabled={!canAct || updateCorrectiveAction.isPending}
          onClick={() => updateCorrectiveAction.mutate({ status })}
        >
          {updateCorrectiveAction.isPending ? 'Saving…' : 'Update status'}
        </Button>
        {updateCorrectiveAction.isError && (
          <p role="alert" className="w-full text-sm text-destructive">
            {updateCorrectiveAction.error.message}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
