import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TextField, TextareaField } from '@/components/shared/FormControls';
import { createCaseSchema, CreateCaseFormValues } from '@/validation/caseSchemas';
import { useCreateCase } from '@/hooks/useCaseMutations';

/**
 * Exists so POST /cases has a reachable caller from the UI; without it
 * CaseService.createCase would be dead code from the client's perspective.
 */
export function CreateCaseForm({ onCreated }: { onCreated: () => void }) {
  const createCase = useCreateCase();
  const navigate = useNavigate();
  const { control, handleSubmit, reset, formState } = useForm<CreateCaseFormValues>({
    resolver: zodResolver(createCaseSchema),
    mode: 'onTouched',
    defaultValues: { title: '', description: '', reportedBy: '' },
  });

  function onSubmit(values: CreateCaseFormValues) {
    createCase.mutate(values, {
      onSuccess: (created) => {
        reset();
        onCreated();
        navigate(`/cases/${created.id}`);
      },
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Report a new case</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
          <TextField control={control} name="title" label="Title" placeholder="Loading bay slip" />
          <TextField
            control={control}
            name="reportedBy"
            label="Reported by"
            placeholder="frontline@example.com"
          />
          <div className="sm:col-span-2">
            <TextareaField
              control={control}
              name="description"
              label="Description"
              placeholder="A worker slipped near the loading bay. No injury reported, but the area was wet and there was no warning sign."
            />
          </div>
          {createCase.isError && (
            <p role="alert" className="text-sm text-destructive sm:col-span-2">
              {createCase.error.message}
            </p>
          )}
          <div className="sm:col-span-2">
            <Button type="submit" disabled={!formState.isValid || createCase.isPending}>
              {createCase.isPending ? 'Reporting…' : 'Report case'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
