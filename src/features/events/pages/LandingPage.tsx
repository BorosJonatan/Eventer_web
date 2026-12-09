import { useEffect, useRef, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';

import { Button } from '../../../components/ui/Button';
import { TextField } from '../../../components/ui/TextField';
import { EventResults } from '../EventResults';

export function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchInput.current) searchInput.current.value = query;
  }, [query]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const search = String(formData.get('q') ?? '').trim();
    setSearchParams(search ? { q: search } : {});
  }

  return (
    <main
      id="tartalom"
      tabIndex={-1}
      className="mx-auto max-w-6xl px-5 pt-6 pb-12 sm:px-8 sm:pt-9 sm:pb-16"
    >
      <section
        aria-labelledby="landing-title"
        className="relative isolate overflow-hidden rounded-panel bg-brand-dark px-5 py-8 text-white sm:px-10 sm:py-12 lg:px-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-56 -right-36 -z-10 size-160 rounded-full border border-white/15 shadow-[0_0_0_48px_#ffffff0d,0_0_0_96px_#ffffff08] lg:right-5"
        />
        <h1
          id="landing-title"
          className="max-w-3xl text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl"
        >
          Fedezz fel eseményeket
        </h1>
        <p className="mt-4 max-w-xl text-lg text-brand-soft">
          Keress név vagy helyszín alapján, akár fiók nélkül is.
        </p>
        <form
          role="search"
          aria-label="Eseménykeresés"
          onSubmit={submitSearch}
          className="mt-7 grid max-w-2xl gap-3 rounded-control bg-white p-3 text-ink shadow-lg sm:grid-cols-[1fr_auto] sm:items-end sm:p-4"
        >
          <TextField
            ref={searchInput}
            type="search"
            name="q"
            label="Esemény neve vagy helyszíne"
            placeholder="Például Workshop vagy Budapest"
            defaultValue={query}
          />
          <Button type="submit">Keresés</Button>
        </form>
      </section>

      <section aria-labelledby="results-title" className="mt-8 sm:mt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="results-title"
              className="text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              {query ? 'Keresési találatok' : 'Közelgő események'}
            </h2>
          </div>
          {query && (
            <Button variant="secondary" onClick={() => setSearchParams({})}>
              Keresés törlése
            </Button>
          )}
        </div>

        <EventResults query={query} />
      </section>
    </main>
  );
}
