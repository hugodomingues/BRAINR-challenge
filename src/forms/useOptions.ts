import { useEffect, useState } from 'react';
import { getJson } from '../api/http';
import { toOptions } from './options';
import type { Option, OptionsSource } from './types';

export type OptionsState =
  | { status: 'loading' }
  | { status: 'ready'; options: Option[] }
  | { status: 'failed'; message: string };

export const OPTIONS_ERROR = 'Could not load the options.';

function sourceKey(source: OptionsSource): string {
  return `${source.source}|${source.value}|${source.label}`;
}

/**
 * The options of a select: static ones are ready at once, options from an endpoint are fetched.
 *
 * Keyed by the source's content, not its object identity, so a definition rebuilt on every render
 * does not refetch. Each result is stored with the key it was loaded for, so changing the source
 * never shows the previous source's options.
 */
export function useOptions(options: Option[] | OptionsSource): OptionsState {
  const source = Array.isArray(options) ? null : options;
  const key = source ? sourceKey(source) : null;
  const [loaded, setLoaded] = useState<{ key: string; state: OptionsState } | null>(null);

  useEffect(() => {
    if (!source || !key) return;

    const controller = new AbortController();
    const settle = (state: OptionsState) => {
      // Ignore answers that arrive after unmount or after the source changed.
      if (!controller.signal.aborted) setLoaded({ key, state });
    };

    getJson(source.source, controller.signal)
      .then((body) => settle({ status: 'ready', options: toOptions(body, source) }))
      .catch(() => settle({ status: 'failed', message: OPTIONS_ERROR }));

    return () => controller.abort();
    // `source` is fully described by `key`: depending on the object would refetch on every render.
  }, [key]);

  if (Array.isArray(options)) return { status: 'ready', options };
  return loaded?.key === key ? loaded.state : { status: 'loading' };
}
