// TODO: Express app assembly.
// Order: cors -> json body parser -> requestLogger -> auth -> routes ->
// errorHandler (must be registered last). Export the configured app
// (not listening) so tests can import it directly with supertest.
export {};
