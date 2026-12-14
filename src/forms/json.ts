// Small runtime checks for JSON from the network, shared by the definition parser and by
// each field type's own `parse`. Each one returns the value with a precise type, or throws
// an Error that says where the problem is, e.g. `fields[1].min: expected a number`.

import { isIsoDate } from '../shared/dates';
import { TODAY } from './types';

export type Json = Record<string, unknown>;

export function fail(path: string, expected: string): never {
  throw new Error(`${path}: expected ${expected}`);
}

export function object(value: unknown, path: string): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(path, 'an object');
  return value as Json;
}

export function text(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.trim() === '') fail(path, 'a non-empty string');
  return value;
}

export function optionalString(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') fail(path, 'a string');
  return value;
}

export function optionalNumber(value: unknown, path: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(path, 'a number');
  return value;
}

export function optionalBoolean(value: unknown, path: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') fail(path, 'a boolean');
  return value;
}

export function optionalDate(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || (value !== TODAY && !isIsoDate(value))) {
    fail(path, `a YYYY-MM-DD date or "${TODAY}"`);
  }
  return value;
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], path: string): T {
  if (!allowed.includes(value as T)) fail(path, `one of ${allowed.join(', ')}`);
  return value as T;
}

/** Leaves out undefined properties, so a parsed object equals the JSON it came from. */
export function defined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}
