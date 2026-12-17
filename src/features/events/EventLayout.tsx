import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router';

import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { useCurrentAccount } from '../auth/session-query';
import { getEventAccess } from './event-access';
import { eventDetailQuery } from './event-query';
import { eventDetailsPath, eventSections, readEventId } from './routes';
import type { EventDetail } from './types';

export type EventLayoutContext = {
  event: EventDetail;
  accountId: string;
  access: ReturnType<typeof getEventAccess>;
};

function EventWorkspace() {
  const { pathname, state } = useLocation();
  const eventId = readEventId(pathname);
  const session = useCurrentAccount();
  const accountId = session.data?.id;
  const detail = useQuery({
    ...eventDetailQuery(eventId, accountId),
    enabled: Boolean(accountId),
  });
  const event = detail.data;
  if (session.isSuccess && !accountId) {
    return (
      <Navigate
        to="/bejelentkezes"
        state={{ returnTo: pathname, eventListState: state }}
        replace
      />
    );
  }
  if (session.isError || detail.isError) {
    const failedQuery = session.isError ? session : detail;
    return (
      <div className="p-5 sm:p-8">
        <Alert tone="error">
          {session.isError
            ? 'Nem sikerült ellenőrizni a bejelentkezést.'
            : 'Az eseményt nem sikerült betölteni.'}
        </Alert>
        <Button
          className="mt-3"
          variant="secondary"
          disabled={failedQuery.isFetching}
          onClick={() => void failedQuery.refetch()}
        >
          Újrapróbálkozás
        </Button>
      </div>
    );
  }
  // The viewer's access may have changed since they last opened this event.
  const checkingCachedAccess = !detail.isFetchedAfterMount && detail.isFetching;
  if (session.isPending || detail.isPending || checkingCachedAccess) {
    return (
      <p role="status" className="p-5 sm:p-8">
        Esemény betöltése…
      </p>
    );
  }
  if (!event) {
    return (
      <h1 className="p-5 text-2xl font-semibold sm:p-8">
        Az esemény nem található
      </h1>
    );
  }

  const access = getEventAccess(accountId, event);
  const detailsPath = eventDetailsPath(event.id);
  if (!accountId || !access.canOpenWorkspace) {
    return (
      <Navigate
        to={detailsPath}
        state={{ ...state, workspaceDenied: true }}
        replace
      />
    );
  }
  return (
    <div className="grid flex-1 grid-rows-[auto_1fr] md:grid-cols-[14rem_minmax(0,1fr)] md:grid-rows-1">
      <nav
        aria-label="Eseménymenü"
        className="border-b border-line bg-surface px-4 py-4 md:border-r md:border-b-0 md:py-8"
      >
        <p className="mb-3 px-3 text-xs font-semibold tracking-widest text-muted uppercase">
          Eseménymenü
        </p>
        {Object.values(eventSections)
          .filter(
            (section) =>
              !('requiredPermission' in section) ||
              access.hasPermission(section.requiredPermission),
          )
          .map((section) => (
            <NavLink
              key={section.path}
              to={`${detailsPath}/${section.path}`}
              end={section.path === eventSections.overview.path}
              state={state}
              className="event-menu-link w-full justify-start"
            >
              {section.label}
            </NavLink>
          ))}
      </nav>
      <div className="min-w-0">
        <Outlet
          context={{ event, accountId, access } satisfies EventLayoutContext}
        />
        <Link
          to={detailsPath}
          state={state}
          className="mx-5 mb-7 inline-block text-sm font-medium text-brand underline underline-offset-4 sm:mx-8"
        >
          Vissza az eseményadatlapra
        </Link>
      </div>
    </div>
  );
}

export function EventLayout() {
  return (
    <main
      id="tartalom"
      tabIndex={-1}
      className="event-workspace flex flex-1 flex-col bg-canvas"
    >
      <EventWorkspace />
    </main>
  );
}
