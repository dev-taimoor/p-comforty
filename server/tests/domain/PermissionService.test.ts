import { describe, it, expect } from 'vitest';
import { PermissionService } from '../../src/domain/permissions/PermissionService';
import { AuthorizationError } from '../../src/domain/errors/DomainError';

describe('PermissionService', () => {
  const service = new PermissionService();

  it('allows a ComplianceManager to create, triage, and close', () => {
    expect(service.can('ComplianceManager', 'create')).toBe(true);
    expect(service.can('ComplianceManager', 'triage')).toBe(true);
    expect(service.can('ComplianceManager', 'close')).toBe(true);
  });

  it('denies a Viewer from triaging or closing', () => {
    expect(service.can('Viewer', 'triage')).toBe(false);
    expect(service.can('Viewer', 'close')).toBe(false);
  });

  it('denies an Auditor from triaging or closing', () => {
    expect(service.can('Auditor', 'triage')).toBe(false);
    expect(service.can('Auditor', 'close')).toBe(false);
  });

  it('assertCan throws AuthorizationError for a disallowed action', () => {
    expect(() => service.assertCan('Viewer', 'close')).toThrow(AuthorizationError);
    expect(() => service.assertCan('Auditor', 'close')).toThrow(AuthorizationError);
  });

  it('assertCan does not throw for an allowed action', () => {
    expect(() => service.assertCan('ComplianceManager', 'triage')).not.toThrow();
  });
});
