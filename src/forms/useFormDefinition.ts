import { useResource, type ResourceState } from '../api/useResource';
import { parseFormDefinition } from './parse';
import type { FormDefinition } from './types';

/** One form's definition from the backend, already with the current client's changes. */
export function useFormDefinition(formId: string): ResourceState<FormDefinition> {
  return useResource(`/api/forms/${encodeURIComponent(formId)}`, parseFormDefinition);
}
