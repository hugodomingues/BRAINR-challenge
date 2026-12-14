// Simulated backend running inside the browser.
//
// It intercepts every fetch() to a path that starts with /api/ and answers it
// with the handlers in routes.ts, after a small delay to mimic the network.
// Any other request goes to the real network.
//
// Treat this folder as "the backend": your frontend code should talk to it
// only through HTTP (fetch), never by importing from it.

import { matchPath, routes, type MockResponse } from './routes';

export interface MockServerOptions {
  latencyMs?: number;
}

function resolveUrl(input: RequestInfo | URL): URL {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const base = globalThis.location?.origin ?? 'http://localhost';
  return new URL(raw, base);
}

async function readBody(input: RequestInfo | URL, init?: RequestInit): Promise<unknown> {
  let text: string | undefined;
  if (typeof init?.body === 'string') {
    text = init.body;
  } else if (input instanceof Request) {
    text = await input.text();
  }
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function toResponse({ status, body }: MockResponse): Response {
  const hasBody = body !== undefined && status !== 204;
  return new Response(hasBody ? JSON.stringify(body) : null, {
    status,
    headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
  });
}

let installed = false;

export function installMockServer({ latencyMs = 400 }: MockServerOptions = {}): void {
  if (installed) return;
  installed = true;

  const realFetch = globalThis.fetch?.bind(globalThis);

  globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = resolveUrl(input);
    if (!url.pathname.startsWith('/api/')) {
      if (!realFetch) throw new TypeError('fetch is not available');
      return realFetch(input, init);
    }

    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const body = await readBody(input, init);

    if (latencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, latencyMs));
    }

    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));

    for (const route of routes) {
      if (route.method !== method) continue;
      const params = matchPath(route.path, url.pathname);
      if (!params) continue;

      try {
        return toResponse(route.handle({ method, path: url.pathname, params, query: url.searchParams, headers, body }));
      } catch (error) {
        console.error('[mock-server]', error);
        return toResponse({ status: 500, body: { message: 'Internal server error' } });
      }
    }

    return toResponse({ status: 404, body: { message: `No route for ${method} ${url.pathname}` } });
  };
}
