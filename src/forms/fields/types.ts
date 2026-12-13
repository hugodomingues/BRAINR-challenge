import type { FieldDefinition } from '../types';

/** Props every field component receives, whatever its type. */
export interface FieldProps<F extends FieldDefinition = FieldDefinition> {
  field: F;
  /** Raw value, as held by the form (always a string). */
  value: string;
  /** Message to show under the field, from the browser checks or from the server. */
  error?: string;
  onChange: (value: string) => void;
}
