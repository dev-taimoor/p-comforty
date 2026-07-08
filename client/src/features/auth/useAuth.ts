import { useCallback, useSyncExternalStore } from 'react';
import { Role } from '@/api/types';
import { setCurrentIdentity, getCurrentIdentity } from '@/api/httpClient';

const STORAGE_KEY = 'ccw:role';
const listeners = new Set<() => void>();

function readStoredRole(): Role {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'ComplianceManager' || stored === 'Auditor' || stored === 'Viewer') {
    return stored;
  }
  return 'ComplianceManager';
}

// Initialize httpClient's identity from storage on module load.
setCurrentIdentity({ id: 'demo-user', role: readStoredRole() });

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

/**
 * There is no real login (out of scope, see ARCHITECTURE.md §10) — this
 * hook is the UI's fake identity, a role toggle backed by localStorage so
 * a page refresh doesn't reset it mid-demo. It exists purely for UX: every
 * control this hook disables is disabled again, independently, by the
 * server's PermissionService — this hook being wrong or bypassed can't
 * grant real access.
 */
export function useAuth() {
  const role = useSyncExternalStore(subscribe, () => getCurrentIdentity().role);

  const setRole = useCallback((next: Role) => {
    localStorage.setItem(STORAGE_KEY, next);
    setCurrentIdentity({ id: 'demo-user', role: next });
    listeners.forEach((listener) => listener());
  }, []);

  return { role, setRole, canAct: role === 'ComplianceManager' };
}
