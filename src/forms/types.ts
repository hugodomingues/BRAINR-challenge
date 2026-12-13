// Data that describes a form. A screen is a FormDefinition, not a component.
// These definitions will come from the backend (plan step 3), so they must stay plain JSON:
// no functions, no dates, no class instances.

import type { SubmitConfig } from '../api/http';

/** Token for "today in the browser's local time", usable wherever a date is expected. */
export const TODAY = '$today';

/** A date as `YYYY-MM-DD`, or TODAY. */
export type DateValue = string;

/** One choice of a select. */
export interface Option {
  value: string;
  label: string;
}

/**
 * Options loaded from an endpoint that returns a JSON array of objects.
 * `value` and `label` name the properties to read from each object,
 * e.g. `{ source: '/api/products', value: 'code', label: 'name' }`.
 */
export interface OptionsSource {
  source: string;
  value: string;
  label: string;
}

/** What every field has, whatever its type. */
interface BaseField {
  /** Property name in the payload sent to the backend, and key of its errors. */
  name: string;
  label: string;
  required?: boolean;
}

export interface TextField extends BaseField {
  type: 'text';
  default?: string;
}

/** Sent to the backend as a number, not as the text typed in the input. */
export interface NumberField extends BaseField {
  type: 'number';
  default?: number;
  min?: number;
  max?: number;
  /** Only whole numbers are accepted. */
  integer?: boolean;
}

export interface DateField extends BaseField {
  type: 'date';
  default?: DateValue;
  min?: DateValue;
  max?: DateValue;
}

export interface SelectField extends BaseField {
  type: 'select';
  default?: string;
  options: Option[] | OptionsSource;
}

/**
 * One field of a form. A union per type, so each type only accepts the properties
 * that make sense for it (e.g. `min` on a select is a compile error).
 */
export type FieldDefinition = TextField | NumberField | DateField | SelectField;

export type FieldType = FieldDefinition['type'];

/** A whole screen: what to show and where to send it. */
export interface FormDefinition {
  id: string;
  title: string;
  fields: FieldDefinition[];
  submit: SubmitConfig;
}
