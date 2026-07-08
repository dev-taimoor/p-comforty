import { ApiErrorBody, Role } from './types';

/**
 * The only place that knows the wire error format. Every hook/mutation
 * above this deals in a typed ApiError, never a raw fetch Response — same
 * "one seam" discipline as the server's errorHandler.ts owning HTTP status
 * mapping.
 */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details?: unknown,
    readonly correlationId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface CurrentIdentity {
  id: string;
  role: Role;
}

let currentIdentity: CurrentIdentity = { id: 'demo-user', role: 'ComplianceManager' };

export function setCurrentIdentity(identity: CurrentIdentity): void {
  currentIdentity = identity;
}

export function getCurrentIdentity(): CurrentIdentity {
  return currentIdentity;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-user-role': currentIdentity.role,
      'x-user-id': currentIdentity.id,
      ...init?.headers,
    },
  });

  if (!res.ok) {
    let body: ApiErrorBody | undefined;
    try {
      body = await res.json();
    } catch {
      // response body wasn't JSON (e.g. a proxy/network-level failure) — fall through
    }
    throw new ApiError(
      body?.error.code ?? 'UNKNOWN_ERROR',
      body?.error.message ?? `Request failed with status ${res.status}`,
      res.status,
      body?.error.details,
      body?.error.correlationId,
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const httpClient = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined }),
};
