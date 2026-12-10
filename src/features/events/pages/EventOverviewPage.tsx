import { useEffect } from 'react';
import { useOutletContext } from 'react-router';

import { StatusBadge } from '../../../components/ui/StatusBadge';
import type { EventLayoutContext } from '../EventLayout';
import { EventTime } from '../EventTime';
import { eventSections } from '../routes';
import type { EventPublic } from '../types';

const statusLabels = {
  published: 'Közzétéve',
  cancelled: 'Lemondva',
  ended: 'Véget ért',
} satisfies Record<EventPublic['status'], string>;

export function EventOverviewPage() {
  const { event, access } = useOutletContext<EventLayoutContext>();
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${event.name} – ${eventSections.overview.label} – Eventer`;
    return () => {
      document.title = previousTitle;
    };
  }, [event.name]);

  return (
    <article className="min-w-0 px-5 py-7 sm:px-8 sm:py-10">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere sm:text-5xl">
          {event.name}
        </h1>
      </header>
      <dl className="grid gap-5 sm:grid-cols-2">
        <div>
          <dt className="text-sm font-medium text-muted">Időpont</dt>
          <dd className="mt-1">
            <EventTime value={event.startsAt} />
            {event.endsAt && (
              <>
                {' '}
                – <EventTime value={event.endsAt} />
              </>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-medium text-muted">Helyszín</dt>
          <dd className="mt-1 wrap-anywhere">{event.location}</dd>
        </div>
      </dl>
      {access.canSeeOrganizerSummary ? (
        <section className="mt-8 border-t border-line pt-6">
          <h2 className="text-xl font-semibold">Szervezői összefoglaló</h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <div>
              <dt className="text-sm font-medium text-muted">
                Esemény állapota
              </dt>
              <dd className="mt-1">
                <StatusBadge>{statusLabels[event.status]}</StatusBadge>
              </dd>
            </div>
            {event.capacity !== undefined && (
              <div>
                <dt className="text-sm font-medium text-muted">
                  Létszámkorlát
                </dt>
                <dd className="mt-1">{event.capacity} fő</dd>
              </div>
            )}
            {event.registration && (
              <div>
                <dt className="text-sm font-medium text-muted">
                  Jelentkezési határidő
                </dt>
                <dd className="mt-1">
                  <EventTime value={event.registration.deadlineAt} />
                </dd>
              </div>
            )}
          </dl>
        </section>
      ) : (
        event.description && (
          <section className="mt-8 border-t border-line pt-6">
            <h2 className="text-xl font-semibold">Az eseményről</h2>
            <p className="mt-3 max-w-prose wrap-anywhere whitespace-pre-wrap">
              {event.description}
            </p>
          </section>
        )
      )}
    </article>
  );
}
