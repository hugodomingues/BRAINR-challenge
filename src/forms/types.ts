// Data that describes a form. A screen is a FormDefinition, not a component.
// These definitions come from the backend, so they must stay plain JSON:
// no functions, no dates, no class instances.

import type { SubmitConfig } from '../api/http';

/** Token for "today in the browser's local time", usable wherever a date is expected. */
export const TODAY = '$today';

/** A date as `YYYY-MM-DD`, or TODAY. */
export type DateValue = string;

/** One choice of a select or radio group. */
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

/** What every field has, whatever its type. The form checks these itself. */
export type CommonField = {
  /** Property name in the payload sent to the backend, and key of its errors. */
  name: string;
  label: string;
  required?: boolean;
};

/**
 * One field of a form, of any type.
 *
 * Open on purpose: field types are registered at runtime (see registry.ts), so neither the list
 * of types nor their own properties are known here. Each field type declares its precise
 * definition in its own file (e.g. `NumberField` in fields/NumberInput.tsx).
 */
export type FieldDefinition = CommonField & {
  type: string;
  [property: string]: unknown;
};

/** A whole screen: what to show and where to send it. */
export interface FormDefinition {
  id: string;
  title: string;
  fields: FieldDefinition[];
  submit: SubmitConfig;
}
