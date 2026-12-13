import { todayIso } from '../shared/dates';
import { TODAY, type DateValue, type FieldDefinition } from './types';

/**
 * What the inputs hold while the user edits: always strings, keyed by field name.
 * Conversion to the types the backend expects happens once, in toPayload.
 */
export type FormValues = Record<string, string>;

/** Turns a DateValue into a real date: TODAY becomes `today`, anything else is returned as is. */
export function resolveDate(value: DateValue, today: string = todayIso()): string {
  return value === TODAY ? today : value;
}

function initialValue(field: FieldDefinition, today: string): string {
  switch (field.type) {
    case 'number':
      return field.default === undefined ? '' : String(field.default);
    case 'date':
      return field.default === undefined ? '' : resolveDate(field.default, today);
    case 'text':
    case 'select':
      return field.default ?? '';
  }
}

/** The values a form starts with, from each field's `default`. */
export function initialValues(fields: FieldDefinition[], today: string = todayIso()): FormValues {
  return Object.fromEntries(fields.map((field) => [field.name, initialValue(field, today)]));
}

function payloadValue(field: FieldDefinition, raw: string): unknown {
  // An empty field is sent as null, whatever its type, so the backend never gets '' or 0 by accident.
  if (raw.trim() === '') return null;
  return field.type === 'number' ? Number(raw) : raw;
}

/**
 * The body to send to the backend: one property per field, converted by type
 * (e.g. a number field is sent as a number). Values of unknown fields are dropped.
 * Run validate first: this function does not reject invalid values.
 */
export function toPayload(fields: FieldDefinition[], values: FormValues): Record<string, unknown> {
  return Object.fromEntries(fields.map((field) => [field.name, payloadValue(field, values[field.name] ?? '')]));
}
