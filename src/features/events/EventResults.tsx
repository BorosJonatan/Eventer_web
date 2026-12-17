import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId } from 'react';
import { Link, useLocation } from 'react-router';

import { EventCard } from '../../components/events/EventCard';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Panel } from '../../components/ui/Panel';
import { sessionQuery, useCurrentAccount } from '../auth/session-query';
import { searchEvents, SessionExpiredError } from './api';
import { getEventRoleBadge } from './event-role-badge';
import { personalLists } from './routes';
import type { EventListItem, EventRole } from './types';

function getCardStatus(event: EventListItem) {
  if (event.status === 'cancelled') {
    return { label: 'Lemondva', tone: 'warning' } as const;
  }
  if (event.status === 'ended') return { label: 'Véget ért' };
  if (event.pricing === 'free') return { label: 'Ingyenes' };
  if (event.pricing === 'paid') return { label: 'Fizetős' };
}

type EventResultsProps = {
  query: string;
  personal?: { role: EventRole; accountId: string };
};

export function EventResults({ query, personal }: EventResultsProps) {
  const { search } = useLocation();
  const listId = useId();
  const client = useQueryClient();
  const session = useCurrentAccount();
  const accountId = personal?.accountId ?? session.data?.id;
  const results = useInfiniteQuery({
    queryKey: personal
      ? ['personal-events', personal.accountId, personal.role]
      : ['public-events', accountId, query],
    queryFn: ({ pageParam, signal }) =>
      searchEvents(query, pageParam, signal, {
        role: personal?.role,
        signedIn: Boolean(accountId),
      }),
    enabled: Boolean(personal) || !session.isPending,
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.pagination.nextCursor,
    retry: false,
  });
  const events = results.data?.pages.flatMap((page) => page.items) ?? [];
  const isMock = results.data?.pages[0]?.isMock;

  useEffect(() => {
    if (results.error instanceof SessionExpiredError) {
      void client.invalidateQueries({ queryKey: sessionQuery.queryKey });
    }
  }, [results.error, client]);

  return (
    <>
      {isMock && <p className="mb-4 text-sm text-muted">Mintaadatok</p>}
      {results.isPending && <Panel role="status">Események betöltése…</Panel>}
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
              title={
                personal
                  ? personalLists[personal.role].empty
                  : query
                    ? 'Nincs találat'
                    : 'Nincs közelgő esemény'
              }
              description={
                query ? 'Próbálj másik nevet vagy helyszínt.' : undefined
              }
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => {
                const badge = accountId && getEventRoleBadge(event.viewerRole);
                const roleBadge = badge
                  ? {
                      ...badge,
                      id: `${listId}-${encodeURIComponent(event.id)}-role`,
                    }
                  : undefined;

                return (
                  <li key={event.id}>
                    <Link
                      to={`/esemeny/${encodeURIComponent(event.id)}`}
                      state={{ search, listRole: personal?.role }}
                      aria-label={event.name}
                      aria-describedby={roleBadge?.id}
                      className="block h-full rounded-panel hover:shadow-md"
                    >
                      <EventCard
                        name={event.name}
                        date={event.startsAt}
                        location={event.location}
                        cover={
                          event.coverImageUrl
                            ? { src: event.coverImageUrl }
                            : undefined
                        }
                        roleBadge={roleBadge}
                        status={getCardStatus(event)}
                      />
                    </Link>
                  </li>
                );
              })}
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
              {results.isFetchingNextPage ? 'Betöltés…' : 'További események'}
            </Button>
          )}
        </>
      )}
    </>
  );
}
