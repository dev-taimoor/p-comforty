import { QueryClient } from '@tanstack/react-query';

/**
 * retry: 1 (not the default 3) — this is a small internal tool, not a
 * public app fighting flaky mobile networks; failing fast surfaces real
 * backend problems sooner. refetchOnWindowFocus: false — a Compliance
 * Manager tabbing between windows while reviewing a case shouldn't have
 * the view silently re-fetch and reset scroll/focus underneath them.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 10_000,
    },
  },
});
