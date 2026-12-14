// Checks done in the browser before sending, for faster feedback.
// The backend stays the final authority: it may still reject values that pass here.

import { todayIso } from '../shared/dates';
import { getFieldType } from './registry';
import type { FieldDefinition } from './types';
import type { FormValues } from './values';

/** The first problem with one field's value, or undefined when it is valid. */
export function validateField(field: FieldDefinition, raw: string, today: string = todayIso()): string | undefined {
  const fieldType = getFieldType(field.type);
  if (!fieldType) {
    // The user can't fill in a field this app can't show, so a required one can't be sent.
    return field.required ? `${field.label} can't be filled in with this version of the app` : undefined;
  }

  if (raw.trim() === '') {
    return field.required ? `${field.label} is required` : undefined;
  }
  return fieldType.validate?.(field, raw, today);
}

/**
 * Errors for the whole form, keyed by field name, in the same shape as the server's
 * field errors so the UI shows both the same way. Empty when everything is valid.
 */
export function validate(
  fields: FieldDefinition[],
  values: FormValues,
  today: string = todayIso(),
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const error = validateField(field, values[field.name] ?? '', today);
    if (error) errors[field.name] = error;
  }
  return errors;
}
