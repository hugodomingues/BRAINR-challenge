// Which client (tenant) this page is for, sent to the backend in the X-Tenant header.
// For this exercise it comes from `?tenant=` in the page URL (e.g. http://localhost:5173/?tenant=acme).
// In production it would come from the user's session, and the backend would read it from the
// auth token instead of trusting a header: only this file would change.

/** Read on every call, not once at startup, so a change of URL is picked up. */
export function currentTenant(): string | null {
  const tenant = new URLSearchParams(globalThis.location?.search ?? '').get('tenant')?.trim();
  return tenant ? tenant : null;
}

/** Headers to add to every request: X-Tenant when there is a client, nothing otherwise. */
export function tenantHeaders(): Record<string, string> {
  const tenant = currentTenant();
  return tenant ? { 'X-Tenant': tenant } : {};
}
