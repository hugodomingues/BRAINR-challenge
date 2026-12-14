import { toSubmitError } from './errors/parsers';
import type { ErrorFormat, SubmitResult } from './errors/types';
import { tenantHeaders } from './tenant';

/** How to submit a form. Same shape as the `submit` object of a form schema. */
export interface SubmitConfig {
  method: 'POST' | 'PUT' | 'PATCH';
  url: string;
  errorFormat: ErrorFormat;
}

export const NETWORK_ERROR = 'Could not reach the server. Check your connection.';

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    // Empty or non-JSON body: the parsers fall back to generic messages.
    return undefined;
  }
}

/**
 * Reads a JSON resource. Throws on network failures, non-2xx statuses and non-JSON bodies:
 * unlike a submit, a failed read has nothing to show per field, so callers only need to know it failed.
 */
export async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal, headers: tenantHeaders() });
  if (!response.ok) {
    throw new Error(`GET ${url} failed with status ${response.status}`);
  }
  return response.json();
}

/** Sends a form payload and turns every outcome into a SubmitResult. Never throws. */
export async function submit<T>(config: SubmitConfig, payload: unknown): Promise<SubmitResult<T>> {
  let response: Response;
  try {
    response = await fetch(config.url, {
      method: config.method,
      headers: { 'Content-Type': 'application/json', ...tenantHeaders() },
      body: JSON.stringify(payload),
    });
  } catch {
    // No response at all (offline, DNS, CORS): there is no status for a parser to use.
    return { ok: false, error: { kind: 'unexpected', message: NETWORK_ERROR } };
  }

  const body = await readJson(response);
  if (response.ok) {
    // Success bodies are trusted for now: checking them would need one type guard per endpoint.
    return { ok: true, data: body as T };
  }
  return { ok: false, error: toSubmitError(config.errorFormat, response.status, body) };
}
