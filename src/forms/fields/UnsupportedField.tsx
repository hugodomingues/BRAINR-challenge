import type { FieldProps } from './types';

/**
 * Shown for a field whose type this version of the app doesn't know, e.g. when the backend
 * starts using a new type before the frontend that supports it is deployed. The rest of the
 * form keeps working; the field's value is not sent, and a required one blocks the submit
 * with a message on this field (see validation.ts).
 */
export function UnsupportedField({ field, error }: FieldProps) {
  return (
    <div className="field">
      <span className="field-label">{field.label}</span>
      <p className="unsupported">This field (type "{field.type}") can't be shown in this version of the app.</p>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
