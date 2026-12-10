import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useCurrentAccount } from '../../auth/session-query';
import { getEventAccess } from '../event-access';
import { eventDetailQuery } from '../event-query';
import { EventTime } from '../EventTime';
import { RegistrationActions } from '../RegistrationActions';
import { eventOverviewPath, personalLists, readEventId } from '../routes';
import type { EventPublic } from '../types';

const pricingLabels = {
  free: 'Ingyenes',
  paid: 'Fizetős',
  unconfigured: 'Nincs megadva',
} satisfies Record<EventPublic['pricing'], string>;

const registrationLabels = {
  scheduled: 'Még nem nyílt meg',
  open: 'Jelentkezés nyitva',
  closed: 'Jelentkezés lezárva',
} satisfies Record<NonNullable<EventPublic['registration']>['phase'], string>;

function EventDetails({
  event,
  accountId,
}: {
  event: EventPublic & { isMock: boolean };
  accountId?: string;
}) {
  const { registration } = event;
  const { state } = useLocation();
  const access = getEventAccess(accountId, event.viewerRole);
  const phase = event.status === 'published' ? registration?.phase : 'closed';

  return (
    <article>
      {state?.workspaceDenied && !access.canOpenWorkspace && (
        <p
          role="status"
          className="mb-5 rounded-control bg-warning-soft p-3 text-warning-ink"
        >
          Az esemény munkaterét a szervező és a jelentkezett résztvevők érhetik
          el.
        </p>
      )}
      <header className="mb-6 sm:mb-8">
        {event.isMock && <p className="mb-2 text-sm text-muted">Mintaadatok</p>}
        <h1 className="mb-3 text-3xl font-semibold tracking-tight wrap-anywhere sm:text-5xl">
          {event.name}
        </h1>
        <p className="text-lg wrap-anywhere">{event.location}</p>
        <p className="mt-1 text-muted">
          <EventTime value={event.startsAt} />
          {event.endsAt && (
            <>
              {' '}
              – <EventTime value={event.endsAt} />
            </>
          )}
        </p>
        {event.status === 'cancelled' && (
          <StatusBadge tone="warning" className="mt-3">
            Lemondva
          </StatusBadge>
        )}
        {event.status === 'ended' && (
          <StatusBadge className="mt-3">Véget ért</StatusBadge>
        )}
        {access.canOpenWorkspace && (
          <div className="mt-4">
            <Link
              to={eventOverviewPath(event.id)}
              state={state}
              className="btn-primary"
            >
              Részletesen
            </Link>
          </div>
        )}
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          {event.coverImageUrl && (
            <img
              src={event.coverImageUrl}
              alt=""
              className="aspect-video w-full rounded-panel bg-brand-soft object-cover"
            />
          )}
          <Panel>
            <section aria-labelledby="about-event">
              <h2 id="about-event" className="text-xl font-semibold">
                Az eseményről
              </h2>
              {event.description && (
                <p className="mt-3 wrap-anywhere whitespace-pre-wrap">
                  {event.description}
                </p>
              )}
              {event.contactEmail && (
                <dl className="mt-4">
                  <dt className="font-medium">Kapcsolattartó e-mail-címe</dt>
                  <dd className="wrap-anywhere">
                    <a
                      href={`mailto:${encodeURIComponent(event.contactEmail).replaceAll('%40', '@')}`}
                      className="rounded-sm text-brand underline underline-offset-2"
                    >
                      {event.contactEmail}
                    </a>
                  </dd>
                </dl>
              )}
            </section>
          </Panel>
        </div>

        <Panel>
          <section aria-labelledby="registration-title">
            <h2 id="registration-title" className="text-xl font-semibold">
              {registration ? 'Jelentkezés' : 'Részvétel'}
            </h2>
            {registration && phase && (
              <StatusBadge
                tone={phase === 'open' && !event.isFull ? 'success' : 'neutral'}
                className="mt-3"
              >
                {phase === 'open' && event.isFull
                  ? 'Betelt'
                  : registrationLabels[phase]}
              </StatusBadge>
            )}
            <dl className="mt-4 space-y-3">
              <div>
                <dt className="font-medium">Részvételi díj</dt>
                <dd className="text-muted">{pricingLabels[event.pricing]}</dd>
              </div>
              {event.capacity !== undefined && (
                <div>
                  <dt className="font-medium">Létszámkorlát</dt>
                  <dd className="text-muted">{event.capacity} fő</dd>
                </div>
              )}
              {registration && (
                <>
                  <div>
                    <dt className="font-medium">Jelentkezés kezdete</dt>
                    <dd className="text-muted">
                      <EventTime value={registration.opensAt} />
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Jelentkezési határidő</dt>
                    <dd className="text-muted">
                      <EventTime value={registration.deadlineAt} />
                    </dd>
                  </div>
                </>
              )}
            </dl>
            <RegistrationActions event={event} accountId={accountId} />
          </section>
        </Panel>
      </div>
    </article>
  );
}

export function EventDetailsPage() {
  const { pathname, state } = useLocation();
  const eventId = readEventId(pathname);
  const session = useCurrentAccount();
  const accountId = session.data?.id;
  const listRole: unknown = state?.listRole;
  const list =
    listRole === 'admin' || listRole === 'participant'
      ? personalLists[listRole]
      : undefined;
  const search = typeof state?.search === 'string' ? state.search : '';
  const event = useQuery({
    ...eventDetailQuery(eventId, accountId),
    enabled: !session.isPending,
  });
  const { registration } = event.data ?? {};
  const boundary =
    registration?.phase === 'open'
      ? registration.deadlineAt
      : registration?.phase === 'scheduled'
        ? registration.opensAt
        : undefined;
  const { refetch, dataUpdatedAt } = event;
  useEffect(() => {
    if (!boundary) return;
    const remaining = Date.parse(boundary) - Date.now();
    const delay = remaining > 0 ? Math.min(remaining, 2_147_483_647) : 30_000;
    const timer = window.setTimeout(() => void refetch(), delay);
    return () => window.clearTimeout(timer);
  }, [boundary, refetch, dataUpdatedAt]);
  const title = `${event.data?.name ?? 'Eseményadatlap'} – Eventer`;

  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;
    return () => {
      document.title = previousTitle;
    };
  }, [title]);

  return (
    <main
      id="tartalom"
      tabIndex={-1}
      className="mx-auto max-w-6xl px-5 pt-6 pb-12 sm:px-8 sm:pt-9 sm:pb-16"
    >
      <Link
        to={{ pathname: list?.path ?? '/', search }}
        className="mb-6 inline-block rounded-sm font-medium text-brand underline underline-offset-4"
      >
        {list?.back ?? 'Vissza az eseményekhez'}
      </Link>
      {event.isPending && (
        <Panel role="status">Eseményadatlap betöltése…</Panel>
      )}
      {event.data === null && (
        <Panel>
          <h1 className="text-2xl font-semibold">Az esemény nem található</h1>
          <p className="mt-2 text-muted">
            Ellenőrizd a linket, vagy keress az események között.
          </p>
        </Panel>
      )}
      {event.isLoadingError && (
        <Panel>
          <Alert tone="error">
            Az eseményadatlapot nem sikerült betölteni.
          </Alert>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => void event.refetch()}
            disabled={event.isFetching}
          >
            Újrapróbálkozás
          </Button>
        </Panel>
      )}
      {event.data && (
        <EventDetails
          key={JSON.stringify([eventId, accountId])}
          event={event.data}
          accountId={accountId}
        />
      )}
    </main>
  );
}
