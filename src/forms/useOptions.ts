import { useResource } from '../api/useResource';
import { toOptions } from './options';
import type { Option, OptionsSource } from './types';

export type OptionsState =
  | { status: 'loading' }
  | { status: 'ready'; options: Option[] }
  | { status: 'failed'; message: string };

export const OPTIONS_ERROR = 'Could not load the options.';

/** The options of a select: static ones are ready at once, options from an endpoint are fetched. */
export function useOptions(options: Option[] | OptionsSource): OptionsState {
  const source = Array.isArray(options) ? null : options;
  // `toOptions` reads the properties named by value and label, so they are part of the key.
  const key = source ? `${source.source}|${source.value}|${source.label}` : null;
  const resource = useResource(source?.source ?? null, (body) => (source ? toOptions(body, source) : []), key);

  if (Array.isArray(options)) return { status: 'ready', options };
  switch (resource.status) {
    case 'ready':
      return { status: 'ready', options: resource.data };
    case 'failed':
      return { status: 'failed', message: OPTIONS_ERROR };
    case 'idle':
    case 'loading':
      return { status: 'loading' };
  }
}
