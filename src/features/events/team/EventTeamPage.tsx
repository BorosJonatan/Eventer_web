import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Navigate, NavLink, useLocation, useOutletContext } from 'react-router';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { Panel } from '../../../components/ui/Panel';
import type { EventLayoutContext } from '../EventLayout';
import {
  eventOverviewPath,
  eventSections,
  eventTeamPath,
  invitationsSection,
} from '../routes';
import { eventTeamQuery } from './api';
import { EventInvitations } from './EventInvitations';

export function EventTeamPage({
  showInvitations = false,
}: {
  showInvitations?: boolean;
}) {
  const { event, accountId, access } = useOutletContext<EventLayoutContext>();
  const { state } = useLocation();
  const label = showInvitations
    ? invitationsSection.label
    : eventSections.team.label;
  const teamPath = eventTeamPath(event.id);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${event.name} – ${label} – Eventer`;
    return () => {
      document.title = previousTitle;
    };
  }, [event.name, label]);

  if (
    !event.isMock ||
    !access.hasPermission(eventSections.team.requiredPermission)
  ) {
    return <Navigate to={eventOverviewPath(event.id)} state={state} replace />;
  }

  return (
    <article className="min-w-0 px-5 py-7 sm:px-8 sm:py-10">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
        {eventSections.team.label}
      </h1>
      <div className="mt-5 border-b border-line pb-4">
        <nav className="event-menu w-fit" aria-label="Eseménycsapat almenüje">
          <NavLink to={teamPath} state={state} end className="event-menu-link">
            Csapattagok
          </NavLink>
          <NavLink
            to={`${teamPath}/${invitationsSection.path}`}
            state={state}
            end
            className="event-menu-link"
          >
            {invitationsSection.label}
          </NavLink>
        </nav>
      </div>
      {showInvitations ? (
        <EventInvitations
          key={JSON.stringify([event.id, accountId])}
          eventId={event.id}
          accountId={accountId}
        />
      ) : (
        <TeamMembers eventId={event.id} accountId={accountId} />
      )}
    </article>
  );
}

const memberSections = [
  { role: 'leader', label: 'Vezetők', empty: 'Még nincs vezető.' },
  { role: 'helper', label: 'Segítők', empty: 'Még nincs segítő.' },
] as const;

function TeamMembers({
  eventId,
  accountId,
}: {
  eventId: string;
  accountId: string;
}) {
  const team = useQuery(eventTeamQuery(eventId, accountId));
  if (team.isPending)
    return (
      <p className="mt-6" role="status">
        Csapattagok betöltése…
      </p>
    );
  if (team.isError) {
    return (
      <div className="mt-6">
        <Alert tone="error">{team.error.message}</Alert>
        <Button
          className="mt-3"
          variant="secondary"
          disabled={team.isFetching}
          onClick={() => void team.refetch()}
        >
          Újrapróbálkozás
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-6 grid items-start gap-5 lg:grid-cols-2">
      {memberSections.map(({ role, label, empty }) => {
        const members = team.data.filter((person) => person.role === role);
        return (
          <Panel key={role}>
            <h2 className="text-xl font-semibold">{label}</h2>
            {members.length ? (
              <ul className="mt-3 divide-y divide-line">
                {members.map(({ id, name }) => (
                  <li className="py-2 wrap-anywhere" key={id}>
                    {name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-muted">{empty}</p>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
