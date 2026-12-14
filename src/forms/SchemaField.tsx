import { UnsupportedField } from './fields/UnsupportedField';
import type { FieldProps } from './fields/types';
import { getFieldType } from './registry';

/** Renders the component registered for a field's type, or a visible fallback for unknown types. */
export function SchemaField(props: FieldProps) {
  const fieldType = getFieldType(props.field.type);
  if (!fieldType) return <UnsupportedField {...props} />;

  // Looked up from the registry, not created here, so its identity is stable between renders.
  const Component = fieldType.component;
  return <Component {...props} />;
}
