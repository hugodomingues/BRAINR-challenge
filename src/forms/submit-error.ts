import type { SubmitError } from '../api/errors/types';

/** The server's message for one field, if the error is a validation error that mentions it. */
export function fieldErrorOf(error: SubmitError | null, field: string): string | undefined {
  return error?.kind === 'validation' ? error.fieldErrors[field] : undefined;
}

/**
 * Removes one field's message, e.g. once the user edits that field.
 * Returns null when nothing is left to show.
 */
export function withoutFieldError(error: SubmitError, field: string): SubmitError | null {
  if (error.kind !== 'validation' || !(field in error.fieldErrors)) return error;

  const fieldErrors = { ...error.fieldErrors };
  delete fieldErrors[field];

  const nothingLeft = Object.keys(fieldErrors).length === 0 && error.formErrors.length === 0;
  return nothingLeft ? null : { ...error, fieldErrors };
}
