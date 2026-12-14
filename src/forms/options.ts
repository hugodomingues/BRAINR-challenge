import { object, text } from './json';
import type { Option, OptionsSource } from './types';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asText(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
}

/**
 * Turns the response of an options endpoint into Option[], reading the properties named by `source`.
 * Items without a usable value or label are dropped. Throws when the body is not an array,
 * because then the endpoint is not an options endpoint at all.
 */
export function toOptions(body: unknown, source: OptionsSource): Option[] {
  if (!Array.isArray(body)) {
    throw new Error(`${source.source} did not return a list`);
  }

  const options: Option[] = [];
  for (const item of body) {
    if (!isObject(item)) continue;
    const value = asText(item[source.value]);
    const label = asText(item[source.label]);
    if (value !== undefined && label !== undefined) options.push({ value, label });
  }
  return options;
}

/** Checks the `options` of a field definition: a static list, or where to load them from. */
export function parseOptionList(value: unknown, path: string): Option[] | OptionsSource {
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

/**
 * Message when a value is not one of the field's static options. Options loaded from an
 * endpoint are only known at runtime, so those are left to the backend.
 */
export function checkOption(label: string, options: Option[] | OptionsSource, value: string): string | undefined {
  if (!Array.isArray(options)) return undefined;
  return options.some((option) => option.value === value) ? undefined : `${label} is not a valid option`;
}
