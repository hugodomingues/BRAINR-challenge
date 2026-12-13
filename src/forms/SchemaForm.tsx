import { useState, type FormEvent } from 'react';
import { SchemaField } from './SchemaField';
import { SubmitErrorBanner } from './SubmitErrorBanner';
import type { FormDefinition } from './types';
import { useSubmit } from './useSubmit';
import { validate } from './validation';
import { initialValues, toPayload, type FormValues } from './values';

interface SchemaFormProps {
  definition: FormDefinition;
}

/**
 * A whole screen built from its definition: fields, browser checks, submit and errors.
 *
 * The values are initialised once. To show another definition, render it with
 * `key={definition.id}` so the form starts over instead of keeping the old values.
 */
export function SchemaForm({ definition }: SchemaFormProps) {
  const { fields, submit, title } = definition;
  const [values, setValues] = useState<FormValues>(() => initialValues(fields));
  const { state, error, run, fail, clearFieldError, fieldError } = useSubmit(submit);

  function handleChange(name: string, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    clearFieldError(name);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const fieldErrors = validate(fields, values);
    if (Object.keys(fieldErrors).length > 0) {
      // Same shape as a server validation error, so both are shown the same way.
      fail({ kind: 'validation', fieldErrors, formErrors: [] });
      return;
    }

    await run(toPayload(fields, values));
  }

  return (
    <form className="card" onSubmit={handleSubmit} noValidate>
      <h2>{title}</h2>

      {fields.map((field) => (
        <SchemaField
          key={field.name}
          field={field}
          value={values[field.name] ?? ''}
          error={fieldError(field.name)}
          onChange={(value) => handleChange(field.name, value)}
        />
      ))}

      <SubmitErrorBanner error={error} />

      <button type="submit" disabled={state.status === 'saving'}>
        {state.status === 'saving' ? 'Saving…' : 'Save'}
      </button>

      {state.status === 'saved' && (
        <p className="message" role="status">
          Saved
        </p>
      )}
    </form>
  );
}
