import { todayIso } from '../shared/dates';
import { getFieldType } from './registry';
import type { FieldDefinition } from './types';

/**
 * What the inputs hold while the user edits: always strings, keyed by field name.
 * Conversion to the types the backend expects happens once, in toPayload.
 */
export type FormValues = Record<string, string>;

function initialValue(field: FieldDefinition, today: string): string {
  const fieldType = getFieldType(field.type);
  if (fieldType?.initialValue) return fieldType.initialValue(field, today);
  return typeof field.default === 'string' ? field.default : '';
}

/** The values a form starts with, from each field's `default`. */
export function initialValues(fields: FieldDefinition[], today: string = todayIso()): FormValues {
  return Object.fromEntries(fields.map((field) => [field.name, initialValue(field, today)]));
}

/**
 * The body to send to the backend: one property per field, converted by its type
 * (e.g. a number field is sent as a number). Empty fields are sent as null, so the backend
 * never gets '' or 0 by accident. Values of unknown fields are dropped, and so are fields of
 * an unsupported type, which the user could not fill in.
 * Run validate first: this function does not reject invalid values.
 */
export function toPayload(fields: FieldDefinition[], values: FormValues): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    const fieldType = getFieldType(field.type);
    if (!fieldType) continue;

    const raw = values[field.name] ?? '';
    if (raw.trim() === '') payload[field.name] = null;
    else payload[field.name] = fieldType.toPayload ? fieldType.toPayload(field, raw) : raw;
  }
  return payload;
}
