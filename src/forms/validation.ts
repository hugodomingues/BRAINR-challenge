// Checks done in the browser before sending, for faster feedback.
// The backend stays the final authority: it may still reject values that pass here.

import { isIsoDate, todayIso } from '../shared/dates';
import { TODAY, type DateField, type FieldDefinition, type NumberField, type SelectField } from './types';
import { resolveDate, type FormValues } from './values';

function checkNumber(field: NumberField, raw: string): string | undefined {
  const value = Number(raw);
  if (!Number.isFinite(value)) return `${field.label} must be a number`;
  if (field.integer && !Number.isInteger(value)) return `${field.label} must be a whole number`;
  if (field.min !== undefined && value < field.min) return `${field.label} must be at least ${field.min}`;
  if (field.max !== undefined && value > field.max) return `${field.label} must be at most ${field.max}`;
  return undefined;
}

function checkDate(field: DateField, value: string, today: string): string | undefined {
  if (!isIsoDate(value)) return `${field.label} must be a valid date`;
  if (field.min !== undefined && value < resolveDate(field.min, today)) {
    return field.min === TODAY ? `${field.label} cannot be in the past` : `${field.label} cannot be before ${field.min}`;
  }
  if (field.max !== undefined && value > resolveDate(field.max, today)) {
    return field.max === TODAY ? `${field.label} cannot be in the future` : `${field.label} cannot be after ${field.max}`;
  }
  return undefined;
}

function checkSelect(field: SelectField, value: string): string | undefined {
  // Options loaded from an endpoint are only known at runtime: the backend checks those.
  if (!Array.isArray(field.options)) return undefined;
  return field.options.some((option) => option.value === value) ? undefined : `${field.label} is not a valid option`;
}

/** The first problem with one field's value, or undefined when it is valid. */
export function validateField(field: FieldDefinition, raw: string, today: string = todayIso()): string | undefined {
  if (raw.trim() === '') {
    return field.required ? `${field.label} is required` : undefined;
  }

  switch (field.type) {
    case 'number':
      return checkNumber(field, raw);
    case 'date':
      return checkDate(field, raw, today);
    case 'select':
      return checkSelect(field, raw);
    case 'text':
      return undefined;
  }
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
