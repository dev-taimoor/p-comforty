import { Role } from './Role';

/**
 * The fake-identity shape every layer above the domain agrees on. Lives in
 * domain/permissions (not api/middleware) so both the API layer (which
 * populates it) and the application layer (which consumes it in every
 * service method) can depend on it without api depending on application or
 * vice versa.
 */
export interface AuthenticatedUser {
  readonly id: string;
  readonly role: Role;
}
