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
