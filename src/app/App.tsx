import { useState } from 'react';
import { useFormList } from '../forms/useFormList';
import { FormScreen } from './FormScreen';

export const FORM_LIST_ERROR = 'The list of forms could not be loaded. Reload the page to try again.';

export function App() {
  const forms = useFormList();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const list = forms.status === 'ready' ? forms.data : [];
  // Until the user picks a tab, the first form is shown.
  const currentId = list.some((form) => form.id === selectedId) ? selectedId : (list[0]?.id ?? null);

  return (
    <div className="layout">
      <header className="shellbar">
        <img className="shellbar-logo" src="/brainr-logo.svg" alt="BRAINR" />
      </header>

      <nav className="tabs" aria-label="Forms">
        {list.map((form) => (
          <button
            key={form.id}
            type="button"
            className={form.id === currentId ? 'tab active' : 'tab'}
            aria-current={form.id === currentId ? 'page' : undefined}
            onClick={() => setSelectedId(form.id)}
          >
            {form.title}
          </button>
        ))}
      </nav>

      <main className="content">
        {forms.status === 'failed' && (
          <div role="alert" className="banner banner-negative">
            <p>{FORM_LIST_ERROR}</p>
          </div>
        )}
        {(forms.status === 'loading' || forms.status === 'idle') && (
          <p className="message" role="status">
            Loading…
          </p>
        )}
        {forms.status === 'ready' && currentId === null && <p className="message">No forms available.</p>}
        {currentId !== null && <FormScreen key={currentId} formId={currentId} />}
      </main>
    </div>
  );
}
