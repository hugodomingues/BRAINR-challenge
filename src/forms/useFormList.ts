import { useResource, type ResourceState } from '../api/useResource';
import { parseFormList, type FormSummary } from './parse';

/** The forms available to the current client, for the navigation. */
export function useFormList(): ResourceState<FormSummary[]> {
  return useResource('/api/forms', parseFormList);
}
