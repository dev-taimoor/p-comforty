import { ReactNode } from 'react';
import { Control, Controller, FieldPath, FieldValues } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

/**
 * One reusable control per input type, shared by every form in the app
 * (CreateCaseForm, the triage/investigation/corrective-action sections of
 * DecisionPanel, ClosureAssistant's review note). Each wires React Hook
 * Form's Controller to a shadcn primitive and renders label + inline error
 * + accessibility attributes (aria-invalid, aria-describedby pointing at
 * the error's id) the same way every time — a form gets this behavior for
 * free just by using these components, rather than every form re-deriving
 * its own error-display and aria wiring.
 */

function FieldShell({
  name,
  label,
  error,
  hint,
  children,
}: {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  const errorId = `${name}-error`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

interface BaseFieldProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  hint?: string;
  disabled?: boolean;
  placeholder?: string;
}

export function TextField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  hint,
  disabled,
  placeholder,
}: BaseFieldProps<TFieldValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell name={name} label={label} error={fieldState.error?.message} hint={hint}>
          <Input
            id={name}
            {...field}
            value={field.value ?? ''}
            disabled={disabled}
            placeholder={placeholder}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={fieldState.error ? `${name}-error` : undefined}
          />
        </FieldShell>
      )}
    />
  );
}

export function TextareaField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  hint,
  disabled,
  placeholder,
}: BaseFieldProps<TFieldValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell name={name} label={label} error={fieldState.error?.message} hint={hint}>
          <Textarea
            id={name}
            {...field}
            value={field.value ?? ''}
            disabled={disabled}
            placeholder={placeholder}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={fieldState.error ? `${name}-error` : undefined}
          />
        </FieldShell>
      )}
    />
  );
}

export function CheckboxField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  disabled,
}: Omit<BaseFieldProps<TFieldValues>, 'hint' | 'placeholder'>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="flex items-center gap-2">
          <Checkbox
            id={name}
            checked={Boolean(field.value)}
            onCheckedChange={(value) => field.onChange(value === true)}
            disabled={disabled}
          />
          <Label htmlFor={name} className={cn('font-normal', disabled && 'opacity-50')}>
            {label}
          </Label>
        </div>
      )}
    />
  );
}

export function SelectField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  disabled,
  placeholder,
  options,
}: BaseFieldProps<TFieldValues> & { options: readonly { value: string; label: string }[] }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell name={name} label={label} error={fieldState.error?.message}>
          <Select value={field.value ?? ''} onValueChange={field.onChange} disabled={disabled}>
            <SelectTrigger
              id={name}
              className="w-48"
              aria-invalid={Boolean(fieldState.error)}
              aria-describedby={fieldState.error ? `${name}-error` : undefined}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldShell>
      )}
    />
  );
}
