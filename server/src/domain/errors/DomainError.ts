export abstract class DomainError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends DomainError {
  readonly code = 'VALIDATION_ERROR';

  constructor(message: string, readonly details?: unknown) {
    super(message);
  }
}

export class NotFoundError extends DomainError {
  readonly code = 'NOT_FOUND';
}

export class AuthorizationError extends DomainError {
  readonly code = 'AUTHORIZATION_ERROR';
}

export class InvalidStateError extends DomainError {
  readonly code = 'INVALID_STATE';
}

export class ClosureBlockedError extends DomainError {
  readonly code = 'CLOSURE_BLOCKED';

  constructor(readonly blockers: readonly string[]) {
    super(`Case cannot be closed: ${blockers.join('; ')}`);
  }
}
