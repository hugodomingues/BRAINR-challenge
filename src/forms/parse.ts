// Runtime checks for form definitions, which come from the network: TypeScript types say
// nothing about what the backend actually sends. Each function returns a clean object with
// only the known properties, or throws an Error whose message says where the problem is
// (e.g. `fields[1].min: expected a number`).

import type { ErrorFormat } from '../api/errors/types';
import type { SubmitConfig } from '../api/http';
import { isIsoDate } from '../shared/dates';
import { TODAY, type FieldDefinition, type FormDefinition, type Option, type OptionsSource } from './types';

type Json = Record<string, unknown>;

function fail(path: string, expected: string): never {
  throw new Error(`${path}: expected ${expected}`);
}

function object(value: unknown, path: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(path, 'an object');
  return value as Json;
}

function text(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim() === '') fail(path, 'a non-empty string');
  return value;
}

function optionalString(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') fail(path, 'a string');
  return value;
}

function optionalNumber(value: unknown, path: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(path, 'a number');
  return value;
}

function optionalBoolean(value: unknown, path: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') fail(path, 'a boolean');
  return value;
}

function optionalDate(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || (value !== TODAY && !isIsoDate(value))) fail(path, `a YYYY-MM-DD date or "${TODAY}"`);
  return value;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], path: string): T {
  if (!allowed.includes(value as T)) fail(path, `one of ${allowed.join(', ')}`);
  return value as T;
}

/** Leaves out undefined properties, so a parsed field equals the JSON it came from. */
function defined<T extends Json>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

function parseOptions(value: unknown, path: string): Option[] | OptionsSource {
  if (Array.isArray(value)) {
    return value.map((item, index) => {
      const option = object(item, `${path}[${index}]`);
      return {
        value: text(option.value, `${path}[${index}].value`),
        label: text(option.label, `${path}[${index}].label`),
      };
    });
  }
  const source = object(value, path);
  return {
    source: text(source.source, `${path}.source`),
    value: text(source.value, `${path}.value`),
    label: text(source.label, `${path}.label`),
  };
}

const FIELD_TYPES = ['text', 'number', 'date', 'select'] as const;

function parseField(value: unknown, path: string): FieldDefinition {
  const field = object(value, path);
  const base = {
    name: text(field.name, `${path}.name`),
    label: text(field.label, `${path}.label`),
    required: optionalBoolean(field.required, `${path}.required`),
  };

  // Unknown types are rejected for now: plan step 4 decides how to show them.
  const type = oneOf(field.type, FIELD_TYPES, `${path}.type`);
  switch (type) {
    case 'text':
      return defined({ ...base, type, default: optionalString(field.default, `${path}.default`) });
    case 'number':
      return defined({
        ...base,
        type,
        default: optionalNumber(field.default, `${path}.default`),
        min: optionalNumber(field.min, `${path}.min`),
        max: optionalNumber(field.max, `${path}.max`),
        integer: optionalBoolean(field.integer, `${path}.integer`),
      });
    case 'date':
      return defined({
        ...base,
        type,
        default: optionalDate(field.default, `${path}.default`),
        min: optionalDate(field.min, `${path}.min`),
        max: optionalDate(field.max, `${path}.max`),
      });
    case 'select':
      return defined({
        ...base,
        type,
        default: optionalString(field.default, `${path}.default`),
        options: parseOptions(field.options, `${path}.options`),
      });
  }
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
