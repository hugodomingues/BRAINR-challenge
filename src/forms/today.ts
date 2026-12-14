import { todayIso } from '../shared/dates';
import { TODAY, type DateValue } from './types';

/** Turns a DateValue into a real date: TODAY becomes `today`, anything else is returned as is. */
export function resolveDate(value: DateValue, today: string = todayIso()): string {
  return value === TODAY ? today : value;
}
