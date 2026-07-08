import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/httpClient';

/**
 * A flat `retry: N` retries EVERY failure, including 400/403/404/422 —
 * none of which a retry fixes. A rejected business rule (422
 * ClosureBlockedError), a permission denial (403), or a malformed request
 * (400) will fail identically on attempt two; retrying just delays the
 * user seeing the real problem. Only failures that might be transient
 * (network blips, 5xx) are worth one retry.
 */
function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return failureCount < 1;
}

/**
 * refetchOnWindowFocus: false — a Compliance Manager tabbing between
 * windows while reviewing a case shouldn't have the view silently
 * re-fetch and reset scroll/focus underneath them.
 *
 * mutations.retry: false — a mutation is a submitted decision (triage,
 * close, ...). Auto-resubmitting it after a failure, even for a
 * network blip, means potentially firing the same POST twice without the
 * user knowing — the retry itself becomes the bug. If it fails, the user
 * sees the error and explicitly resubmits.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetryQuery,
      refetchOnWindowFocus: false,
      staleTime: 10_000,
    },
    mutations: {
      retry: false,
    },
  },
});
