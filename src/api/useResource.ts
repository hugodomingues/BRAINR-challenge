import { useEffect, useState } from 'react';
import { getJson } from './http';

export type ResourceState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'failed' };

/**
 * Loads a JSON resource and checks it with `parse`, which throws when the body is not what is expected.
 *
 * - `url` null means there is nothing to load: the state stays idle.
 * - `key` says when to load again (by default the URL). Pass it when `parse` depends on more than the URL.
 *   Keying by content, not by object identity, means a caller rebuilding its arguments on every
 *   render does not refetch.
 * - Each result is stored with the key it was loaded for, so a new key shows `loading`,
 *   never the previous key's data.
 * - The request is aborted on unmount and when the key changes.
 */
export function useResource<T>(
  url: string | null,
  parse: (body: unknown) => T,
  key: string | null = url,
): ResourceState<T> {
  const [loaded, setLoaded] = useState<{ key: string; state: ResourceState<T> } | null>(null);

  useEffect(() => {
    if (url === null || key === null) return;

    const controller = new AbortController();
    const settle = (state: ResourceState<T>) => {
      // Ignore answers that arrive after unmount or after the key changed.
      if (!controller.signal.aborted) setLoaded({ key, state });
    };

    getJson(url, controller.signal)
      .then((body) => settle({ status: 'ready', data: parse(body) }))
      .catch(() => settle({ status: 'failed' }));

    return () => controller.abort();
    // `url` and `parse` are described by `key`: depending on them would refetch on every render.
  }, [key]);

  if (url === null || key === null) return { status: 'idle' };
  return loaded?.key === key ? loaded.state : { status: 'loading' };
}
