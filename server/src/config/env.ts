/**
 * Single place environment variables are read and given a validated,
 * typed default — not scattered raw process.env.X access with an inline
 * fallback repeated wherever it's needed. Anything reading configuration
 * imports from here, never from process.env directly.
 */
export const env = {
  port: Number(process.env.PORT) || 4000,
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
} as const;
