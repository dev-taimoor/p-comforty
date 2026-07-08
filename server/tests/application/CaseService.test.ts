import { describe, it, expect } from 'vitest';
import { createContainer } from '../../src/config/container';
import { AuthorizationError } from '../../src/domain/errors/DomainError';
import { AuthenticatedUser } from '../../src/domain/permissions/AuthenticatedUser';

const manager: AuthenticatedUser = { id: 'mgr-1', role: 'ComplianceManager' };
const viewer: AuthenticatedUser = { id: 'viewer-1', role: 'Viewer' };

describe('CaseService', () => {
  it('a ComplianceManager can create a case, and a CaseReported audit entry is recorded', async () => {
    const { caseService, auditService } = createContainer();

    const summary = await caseService.createCase(manager, {
      title: 'Loading bay slip',
      description: 'Wet floor, no warning sign',
      reportedBy: 'frontline@example.com',
    });

    expect(summary.status).toBe('Reported');
    expect(summary.riskLevel).toBeNull();

    const trail = await auditService.getTrail(summary.id);
    expect(trail.map((e) => e.action)).toEqual(['CaseReported']);
  });

  it('a Viewer cannot create a case', async () => {
    const { caseService } = createContainer();
    await expect(
      caseService.createCase(viewer, { title: 'x', description: 'y', reportedBy: 'z' }),
    ).rejects.toThrow(AuthorizationError);
  });
});
