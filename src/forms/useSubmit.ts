import { useState } from 'react';
import type { SubmitError } from '../api/errors/types';
import { submit, type SubmitConfig } from '../api/http';
import { fieldErrorOf, withoutFieldError } from './submit-error';

export type SubmitState =
  | { status: 'idle' }
  | { status: 'saving' }
  | { status: 'saved' }
  | { status: 'failed'; error: SubmitError };

/** Submit state of one form: sends the payload, keeps the error and clears it field by field. */
export function useSubmit(config: SubmitConfig) {
  const [state, setState] = useState<SubmitState>({ status: 'idle' });
  const error = state.status === 'failed' ? state.error : null;

  async function run(payload: unknown) {
    setState({ status: 'saving' });
    const result = await submit(config, payload);
    setState(result.ok ? { status: 'saved' } : { status: 'failed', error: result.error });
  }

  /** Shows an error found before sending, in the same way as a server error. */
  function fail(clientError: SubmitError) {
    setState({ status: 'failed', error: clientError });
  }

  function clearFieldError(field: string) {
    setState((current) => {
      if (current.status !== 'failed') return current;
      const remaining = withoutFieldError(current.error, field);
      return remaining ? { status: 'failed', error: remaining } : { status: 'idle' };
    });
  }

  return {
    state,
    error,
    run,
    fail,
    clearFieldError,
    fieldError: (field: string) => fieldErrorOf(error, field),
  };
}
