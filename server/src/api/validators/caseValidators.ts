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

export const caseIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Case id is required.').max(200),
});

export const createCaseSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(200),
  description: z.string().trim().min(1, 'Description is required.').max(5000),
  reportedBy: z.string().trim().min(1, 'Reported by is required.').max(200),
});

export const triageSchema = z.object({
  hasInjury: z.boolean(),
  hazardPresent: z.boolean(),
  isRepeatIncident: z.boolean(),
  requiresInvestigation: z.boolean(),
  requiresCorrectiveAction: z.boolean(),
  notes: z.string().trim().min(1).max(2000).optional(),
});

export const investigationSchema = z.object({
  outcome: z.enum(['Cleared', 'ConfirmedIssue']),
});

export const correctiveActionSchema = z.object({
  status: z.enum(['Open', 'Completed']),
});

export const closeCaseSchema = z.object({
  reviewNote: z.string().trim().min(1).max(2000).optional(),
});
