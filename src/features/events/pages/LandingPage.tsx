import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useRef, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';

import eventerLogo from '../../../../eventer-arculati-demo/dist/logo.svg';
import { EventCard } from '../../../components/events/EventCard';
import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Panel } from '../../../components/ui/Panel';
import { TextField } from '../../../components/ui/TextField';
import { searchEvents } from '../api';
import type { EventListItem } from '../types';

function getCardStatus(event: EventListItem) {
  if (event.status === 'cancelled') {
    return { label: 'Elmarad', tone: 'warning' } as const;
  }
  if (event.status === 'ended') return { label: 'Véget ért' };
  if (event.pricing === 'free') return { label: 'Ingyenes' };
  if (event.pricing === 'paid') return { label: 'Fizetős' };
}

export function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() ?? '';
  const searchInput = useRef<HTMLInputElement>(null);
  const results = useInfiniteQuery({
    queryKey: ['public-events', query],
    queryFn: ({ pageParam, signal }) => searchEvents(query, pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.pagination.nextCursor,
    retry: false,
  });
  const events = results.data?.pages.flatMap((page) => page.items) ?? [];
  const isMock = results.data?.pages[0]?.isMock;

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
    <>
      <a
        href="#tartalom"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-white focus:p-3"
      >
        Ugrás a tartalomra
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-3 px-5 py-4 sm:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-xl font-bold text-brand-dark"
          >
            <img src={eventerLogo} alt="" width="29" height="33" />
            Eventer
          </Link>
          <nav aria-label="Fiók" className="flex flex-wrap gap-2 sm:gap-3">
            <Link to="/bejelentkezes" className="btn-secondary text-sm">
              Bejelentkezés
            </Link>
            <Link to="/regisztracio" className="btn-primary text-sm">
              Regisztráció
            </Link>
          </nav>
        </div>
      </header>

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
              {isMock && <p className="mt-1 text-sm text-muted">Mintaadatok</p>}
            </div>
            {query && (
              <Button variant="secondary" onClick={() => setSearchParams({})}>
                Keresés törlése
              </Button>
            )}
          </div>

          {results.isPending && (
            <Panel role="status">Események betöltése…</Panel>
          )}
          {results.isLoadingError && (
            <Panel>
              <Alert tone="error">Az eseményeket nem sikerült betölteni.</Alert>
              <Button
                variant="secondary"
                className="mt-3"
                onClick={() => void results.refetch()}
                disabled={results.isFetching}
              >
                Újrapróbálkozás
              </Button>
            </Panel>
          )}
          {results.data && (
            <>
              <p className="sr-only" role="status">
                {events.length} megjelenített esemény
              </p>
              {events.length === 0 ? (
                <EmptyState
                  title={query ? 'Nincs találat' : 'Nincs közelgő esemény'}
                  description={
                    query ? 'Próbálj másik nevet vagy helyszínt.' : undefined
                  }
                />
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {events.map((event) => (
                    <li key={event.id}>
                      <EventCard
                        name={event.name}
                        date={event.startsAt}
                        location={event.location}
                        cover={
                          event.coverImageUrl
                            ? { src: event.coverImageUrl }
                            : undefined
                        }
                        status={getCardStatus(event)}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {results.isFetchNextPageError && (
                <Alert tone="error" className="mt-4">
                  A további eseményeket nem sikerült betölteni.
                </Alert>
              )}
              {results.hasNextPage && (
                <Button
                  variant="secondary"
                  className="mt-4"
                  onClick={() => void results.fetchNextPage()}
                  disabled={results.isFetching}
                >
                  {results.isFetchingNextPage
                    ? 'Betöltés…'
                    : 'További események'}
                </Button>
              )}
            </>
          )}
        </section>
      </main>
    </>
  );
}
