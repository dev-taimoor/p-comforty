import { z } from 'zod';

/**
 * Hand-mirrored, client-side copies of server/src/api/validators/
 * caseValidators.ts — same documented trade-off as api/types.ts (see
 * decisions.md). These exist purely for fast inline feedback; the server
 * remains the actual source of truth and re-validates independently.
 */

/** Same named length tiers as the server's caseValidators.ts — kept in
 * sync by hand as part of the documented mirroring trade-off. */
const SHORT_TEXT_MAX = 200;
const LONG_TEXT_MAX = 5000;
const NOTE_MAX = 2000;

export const createCaseSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(SHORT_TEXT_MAX),
  description: z.string().trim().min(1, 'Description is required.').max(LONG_TEXT_MAX),
  reportedBy: z.string().trim().min(1, 'Reported by is required.').max(SHORT_TEXT_MAX),
});
export type CreateCaseFormValues = z.infer<typeof createCaseSchema>;

export const triageSchema = z.object({
  hasInjury: z.boolean(),
  hazardPresent: z.boolean(),
  isRepeatIncident: z.boolean(),
  requiresInvestigation: z.boolean(),
  requiresCorrectiveAction: z.boolean(),
  notes: z.string().trim().min(1).max(NOTE_MAX).optional().or(z.literal('')),
});
export type TriageFormValues = z.infer<typeof triageSchema>;

export const investigationSchema = z.object({
  outcome: z.enum(['Cleared', 'ConfirmedIssue'], {
    errorMap: () => ({ message: 'Select an outcome.' }),
  }),
});
export type InvestigationFormValues = z.infer<typeof investigationSchema>;

export const correctiveActionSchema = z.object({
  status: z.enum(['Open', 'Completed'], {
    errorMap: () => ({ message: 'Select a status.' }),
  }),
});
export type CorrectiveActionFormValues = z.infer<typeof correctiveActionSchema>;

export const closeCaseSchema = z.object({
  reviewNote: z.string().trim().min(1).max(NOTE_MAX).optional().or(z.literal('')),
});
export type CloseCaseFormValues = z.infer<typeof closeCaseSchema>;
