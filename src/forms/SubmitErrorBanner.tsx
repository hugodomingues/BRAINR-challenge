import type { SubmitError } from '../api/errors/types';

/**
 * Errors that belong to no single field: conflicts, unexpected failures and
 * validation messages without a field. Field messages are shown by FormField.
 */
export function SubmitErrorBanner({ error }: { error: SubmitError | null }) {
  if (!error) return null;

  const messages = error.kind === 'validation' ? error.formErrors : [error.message];
  if (messages.length === 0) return null;

  const tone = error.kind === 'conflict' ? 'banner-critical' : 'banner-negative';
  return (
    <div role="alert" className={`banner ${tone}`}>
      {messages.map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  );
}
