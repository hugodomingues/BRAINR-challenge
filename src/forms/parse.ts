// Runtime checks for form definitions, which come from the network: TypeScript types say
// nothing about what the backend actually sends. Each function returns a clean object with
// only the known properties, or throws an Error whose message says where the problem is
// (e.g. `fields[1].min: expected a number`). Each field type checks its own properties
// (see registry.ts); this file checks the rest.

import type { ErrorFormat } from '../api/errors/types';
import type { SubmitConfig } from '../api/http';
import { defined, fail, object, oneOf, optionalBoolean, text } from './json';
import { getFieldType } from './registry';
import type { FieldDefinition, FormDefinition } from './types';

function parseField(value: unknown, path: string): FieldDefinition {
  const json = object(value, path);
  const common = defined({
    name: text(json.name, `${path}.name`),
    label: text(json.label, `${path}.label`),
    required: optionalBoolean(json.required, `${path}.required`),
  });
  const type = text(json.type, `${path}.type`);

  const fieldType = getFieldType(type);
  // An unknown type is kept with its common properties only, so the screen shows a fallback for
  // that one field instead of failing as a whole (see fields/UnsupportedField.tsx).
  return fieldType ? fieldType.parse(json, common, path) : { ...common, type };
}

const METHODS = ['POST', 'PUT', 'PATCH'] as const;
const ERROR_FORMATS: readonly ErrorFormat[] = ['errors-array', 'field-errors-map'];

function parseSubmit(value: unknown, path: string): SubmitConfig {
  const submit = object(value, path);
  return {
    method: oneOf(submit.method, METHODS, `${path}.method`),
    url: text(submit.url, `${path}.url`),
    errorFormat: oneOf(submit.errorFormat, ERROR_FORMATS, `${path}.errorFormat`),
  };
}

/** Checks a form definition from GET /api/forms/:id. */
export function parseFormDefinition(body: unknown): FormDefinition {
  const form = object(body, 'form');
  if (!Array.isArray(form.fields)) fail('form.fields', 'an array');

  const fields = form.fields.map((field, index) => parseField(field, `fields[${index}]`));
  const names = new Set<string>();
  for (const [index, field] of fields.entries()) {
    // Values and errors are keyed by name, so two fields with one name would overwrite each other.
    if (names.has(field.name)) fail(`fields[${index}].name`, `a unique name, "${field.name}" is repeated`);
    names.add(field.name);
  }

  return {
    id: text(form.id, 'form.id'),
    title: text(form.title, 'form.title'),
    fields,
    submit: parseSubmit(form.submit, 'form.submit'),
  };
}

export interface FormSummary {
  id: string;
  title: string;
}

/** Checks the list of forms from GET /api/forms. */
export function parseFormList(body: unknown): FormSummary[] {
  if (!Array.isArray(body)) fail('forms', 'an array');
  return body.map((item, index) => {
    const form = object(item, `forms[${index}]`);
    return { id: text(form.id, `forms[${index}].id`), title: text(form.title, `forms[${index}].title`) };
  });
}
