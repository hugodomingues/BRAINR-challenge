// The field registry: which field types exist and how each one behaves.
//
// A field type brings everything about itself in one object (component, runtime check of its
// definition, initial value, validation, conversion for the payload). The renderer and the form
// helpers only ask the registry, so a new type is one new file plus one `registerFieldType` call,
// with no change to SchemaForm, SchemaField, values.ts, validation.ts or parse.ts.

import type { ComponentType } from 'react';
import { dateFieldType } from './fields/DateInput';
import { numberFieldType } from './fields/NumberInput';
import { radioFieldType } from './fields/RadioInput';
import { selectFieldType } from './fields/SelectInput';
import { textFieldType } from './fields/TextInput';
import type { FieldProps } from './fields/types';
import type { Json } from './json';
import type { CommonField, FieldDefinition } from './types';

export interface FieldType<F extends FieldDefinition = FieldDefinition> {
  /** The value of `type` in definitions. */
  type: F['type'];
  component: ComponentType<FieldProps<F>>;
  /**
   * Checks this type's own properties in a definition from the network and returns the field with
   * only known properties. `common` (name, label, required) is already checked. Throws an Error
   * mentioning `path` when something is wrong (see json.ts).
   */
  parse: (json: Json, common: CommonField, path: string) => F;
  /** The value the form starts with. Default: `default` when it is a string, otherwise empty. */
  initialValue?: (field: F, today: string) => string;
  /** Checks a non-empty value; `required` is checked by the form. Default: always valid. */
  validate?: (field: F, value: string, today: string) => string | undefined;
  /** Converts a non-empty value for the payload; empty values are sent as null. Default: the text. */
  toPayload?: (field: F, value: string) => unknown;
}

const registry = new Map<string, FieldType>();

/**
 * Adds a field type. Returns a function that removes it again (used by tests).
 * Throws when the type is already registered, so two modules can't silently replace each other.
 */
export function registerFieldType<F extends FieldDefinition>(fieldType: FieldType<F>): () => void {
  if (registry.has(fieldType.type)) {
    throw new Error(`Field type "${fieldType.type}" is already registered`);
  }
  // The one cast of the registry. Safe because a field only ever reaches the entry registered
  // under its own `type`, and that entry's `parse` produced it.
  registry.set(fieldType.type, fieldType as unknown as FieldType);
  return () => {
    registry.delete(fieldType.type);
  };
}

/** The field type registered under `type`, or undefined for a type this app doesn't know. */
export function getFieldType(type: string): FieldType | undefined {
  return registry.get(type);
}

registerFieldType(textFieldType);
registerFieldType(numberFieldType);
registerFieldType(dateFieldType);
registerFieldType(selectFieldType);
registerFieldType(radioFieldType);
