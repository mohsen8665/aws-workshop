export class NotFoundError extends Error {
  constructor(resource: string, id: string) {
    super(`${resource} not found: ${id}`);
    this.name = 'NotFoundError';
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(`ValidationError: ${message}`);
    this.name = 'ValidationError';
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(`ConflictError: ${message}`);
    this.name = 'ConflictError';
    Error.captureStackTrace?.(this, this.constructor);
  }
}
