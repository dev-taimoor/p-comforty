import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { CheckboxField, TextareaField, SelectField } from '@/components/shared/FormControls';
import {
  triageSchema,
  TriageFormValues,
  investigationSchema,
  InvestigationFormValues,
  correctiveActionSchema,
  CorrectiveActionFormValues,
} from '@/validation/caseSchemas';
import {
  useSubmitTriage,
  useRecordInvestigation,
  useUpdateCorrectiveAction,
} from '@/hooks/useCaseMutations';
import { CaseDetailDto, TriageDecisionDto, CorrectiveActionStatus } from '@/api/types';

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
          <TriageSummary decision={detail.triageDecision} />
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

function TriageSummary({ decision }: { decision: TriageDecisionDto }) {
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
  const submitTriage = useSubmitTriage(caseId);
  const { control, handleSubmit, formState } = useForm<TriageFormValues>({
    resolver: zodResolver(triageSchema),
    mode: 'onTouched',
    defaultValues: {
      hasInjury: false,
      hazardPresent: false,
      isRepeatIncident: false,
      requiresInvestigation: false,
      requiresCorrectiveAction: false,
      notes: '',
    },
  });

  function onSubmit(values: TriageFormValues) {
    submitTriage.mutate({ ...values, notes: values.notes?.trim() || undefined });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Triage this case</CardTitle>
        <CardDescription>Risk level is calculated automatically from the factors below.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-3 sm:grid-cols-3">
            <CheckboxField control={control} name="hasInjury" label="Injury reported" disabled={!canAct} />
            <CheckboxField control={control} name="hazardPresent" label="Hazard present" disabled={!canAct} />
            <CheckboxField control={control} name="isRepeatIncident" label="Repeat incident" disabled={!canAct} />
          </div>
          <Separator />
          <div className="grid gap-3 sm:grid-cols-2">
            <CheckboxField
              control={control}
              name="requiresInvestigation"
              label="Requires investigation"
              disabled={!canAct}
            />
            <CheckboxField
              control={control}
              name="requiresCorrectiveAction"
              label="Requires corrective action"
              disabled={!canAct}
            />
          </div>
          <TextareaField
            control={control}
            name="notes"
            label="Notes (optional)"
            placeholder="Any context for this triage decision"
            disabled={!canAct}
          />
          {submitTriage.isError && (
            <p role="alert" className="text-sm text-destructive">
              {submitTriage.error.message}
            </p>
          )}
          <Button type="submit" disabled={!canAct || !formState.isValid || submitTriage.isPending}>
            {submitTriage.isPending ? 'Recording…' : 'Record triage'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function InvestigationSection({ caseId, canAct }: { caseId: string; canAct: boolean }) {
  const recordInvestigation = useRecordInvestigation(caseId);
  const { control, handleSubmit, formState } = useForm<InvestigationFormValues>({
    resolver: zodResolver(investigationSchema),
    mode: 'onTouched',
  });

  function onSubmit(values: InvestigationFormValues) {
    recordInvestigation.mutate(values);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Investigation outcome</CardTitle>
        <CardDescription>This case was flagged as requiring an investigation.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-wrap items-end gap-3" noValidate>
          <SelectField
            control={control}
            name="outcome"
            label="Outcome"
            placeholder="Select outcome"
            disabled={!canAct}
            options={[
              { value: 'Cleared', label: 'Cleared' },
              { value: 'ConfirmedIssue', label: 'Confirmed issue' },
            ]}
          />
          <Button type="submit" disabled={!canAct || !formState.isValid || recordInvestigation.isPending}>
            {recordInvestigation.isPending ? 'Saving…' : 'Save outcome'}
          </Button>
          {recordInvestigation.isError && (
            <p role="alert" className="w-full text-sm text-destructive">
              {recordInvestigation.error.message}
            </p>
          )}
        </form>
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
  const updateCorrectiveAction = useUpdateCorrectiveAction(caseId);
  const { control, handleSubmit, formState } = useForm<CorrectiveActionFormValues>({
    resolver: zodResolver(correctiveActionSchema),
    mode: 'onTouched',
    defaultValues: { status: currentStatus ?? 'Open' },
  });

  function onSubmit(values: CorrectiveActionFormValues) {
    updateCorrectiveAction.mutate(values);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Corrective action</CardTitle>
        <CardDescription>This case was flagged as requiring corrective action.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-wrap items-end gap-3" noValidate>
          <SelectField
            control={control}
            name="status"
            label="Status"
            disabled={!canAct}
            options={[
              { value: 'Open', label: 'Open' },
              { value: 'Completed', label: 'Completed' },
            ]}
          />
          <Button type="submit" disabled={!canAct || !formState.isValid || updateCorrectiveAction.isPending}>
            {updateCorrectiveAction.isPending ? 'Saving…' : 'Update status'}
          </Button>
          {updateCorrectiveAction.isError && (
            <p role="alert" className="w-full text-sm text-destructive">
              {updateCorrectiveAction.error.message}
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
