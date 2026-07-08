import { z } from 'zod';

/**
 * Single authoritative runtime-validation schema per request shape. The
 * application layer's hand-written input types (application/dto/CaseDto.ts)
 * are NOT derived from these via z.infer, because that would make the
 * application layer depend on the api layer's validation library —
 * backwards, violates api-depends-on-application. Instead these schemas are
 * kept structurally compatible with those types by hand; if they ever
 * drift, tsc fails at the controller call site (structural typing enforces
 * it without needing a shared import).
 */

/** Named length tiers, not repeated bare numbers — a short identifier/label
 * field, a long free-text field, and a note-length field all mean something
 * different even when two of them happen to share a limit today. */
const SHORT_TEXT_MAX = 200;
const LONG_TEXT_MAX = 5000;
const NOTE_MAX = 2000;

export const caseIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Case id is required.').max(SHORT_TEXT_MAX),
});

export const createCaseSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(SHORT_TEXT_MAX),
  description: z.string().trim().min(1, 'Description is required.').max(LONG_TEXT_MAX),
  reportedBy: z.string().trim().min(1, 'Reported by is required.').max(SHORT_TEXT_MAX),
});

export const triageSchema = z.object({
  hasInjury: z.boolean(),
  hazardPresent: z.boolean(),
  isRepeatIncident: z.boolean(),
  requiresInvestigation: z.boolean(),
  requiresCorrectiveAction: z.boolean(),
  notes: z.string().trim().min(1).max(NOTE_MAX).optional(),
});

export const investigationSchema = z.object({
  outcome: z.enum(['Cleared', 'ConfirmedIssue']),
});

export const correctiveActionSchema = z.object({
  status: z.enum(['Open', 'Completed']),
});

export const closeCaseSchema = z.object({
  reviewNote: z.string().trim().min(1).max(NOTE_MAX).optional(),
});
