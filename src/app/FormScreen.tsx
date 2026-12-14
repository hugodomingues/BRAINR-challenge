import { SchemaForm } from '../forms/SchemaForm';
import { useFormDefinition } from '../forms/useFormDefinition';

export const FORM_LOAD_ERROR = 'This form could not be loaded. Reload the page to try again.';

/** Loads one form's definition from the backend and renders it. */
export function FormScreen({ formId }: { formId: string }) {
  const definition = useFormDefinition(formId);

  switch (definition.status) {
    case 'ready':
      // Keyed by id so another form starts with its own values, not the previous form's.
      return <SchemaForm key={definition.data.id} definition={definition.data} />;
    case 'failed':
      return (
        <div role="alert" className="banner banner-negative">
          <p>{FORM_LOAD_ERROR}</p>
        </div>
      );
    case 'idle':
    case 'loading':
      return (
        <p className="message" role="status">
          Loading form…
        </p>
      );
  }
}
