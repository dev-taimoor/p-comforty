import { describe, it, expect } from 'vitest';
import { PermissionService } from '../../src/domain/permissions/PermissionService';
import { AuthorizationError } from '../../src/domain/errors/DomainError';

describe('PermissionService', () => {
  const service = new PermissionService();

  it('allows a Manager to triage and close', () => {
    expect(service.can('Manager', 'triage')).toBe(true);
    expect(service.can('Manager', 'close')).toBe(true);
  });

  it('denies a Viewer from triaging or closing', () => {
    expect(service.can('Viewer', 'triage')).toBe(false);
    expect(service.can('Viewer', 'close')).toBe(false);
  });

  it('assertCan throws AuthorizationError for a disallowed action', () => {
    expect(() => service.assertCan('Viewer', 'close')).toThrow(AuthorizationError);
  });

  it('assertCan does not throw for an allowed action', () => {
    expect(() => service.assertCan('Manager', 'triage')).not.toThrow();
  });
});
