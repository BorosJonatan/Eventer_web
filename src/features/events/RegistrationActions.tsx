import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useRef } from 'react';
import { Link, useLocation } from 'react-router';

import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { sessionQuery } from '../auth/session-query';
import { changeRegistration, SessionExpiredError } from './api';
import { eventDetailQuery } from './event-query';
import { getEventRoleBadge } from './event-role-badge';
import type { EventPublic } from './types';

export function RegistrationActions({
  event,
  accountId,
}: {
  event: EventPublic;
  accountId?: string;
}) {
  const { pathname, state } = useLocation();
  const client = useQueryClient();
  const participant = event.viewerRole === 'participant';
  const roleBadge = getEventRoleBadge(event.viewerRole);
  const organizer =
    event.viewerRole === 'admin' ||
    event.viewerRole === 'leader' ||
    event.viewerRole === 'helper';
  const action = participant ? 'withdraw' : 'join';
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const eventNameId = useId();
  const mutation = useMutation({
    mutationFn: (confirmedAction: 'join' | 'withdraw') =>
      changeRegistration(event.id, confirmedAction),
    onSuccess: async (detail) => {
      const { queryKey } = eventDetailQuery(event.id, accountId);
      await client.cancelQueries({ queryKey, exact: true });
      client.setQueryData(queryKey, detail);
    },
    onError: async (error) => {
      if (error instanceof SessionExpiredError) {
        await client.invalidateQueries({ queryKey: sessionQuery.queryKey });
      }
      await client.invalidateQueries({ queryKey: ['public-event', event.id] });
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['public-events', accountId] }),
        client.invalidateQueries({
          queryKey: ['personal-events', accountId, 'participant'],
        }),
      ]),
  });
  const open =
    event.status === 'published' && event.registration?.phase === 'open';
  const canAct = open && !organizer && (participant || !event.isFull);

  return (
    <div className="mt-4 grid justify-items-start gap-3">
      {roleBadge && (
        <StatusBadge tone={roleBadge.tone}>{roleBadge.label}</StatusBadge>
      )}
      {canAct &&
        (accountId ? (
          <>
            <Button
              variant={participant ? 'secondary' : 'primary'}
              aria-haspopup="dialog"
              disabled={mutation.isPending}
              onClick={() => dialog.current?.showModal()}
            >
              {participant ? 'Jelentkezés visszavonása' : 'Jelentkezem'}
            </Button>
            <dialog
              key={action}
              ref={dialog}
              aria-labelledby={titleId}
              aria-describedby={eventNameId}
              className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-panel border border-line bg-canvas p-6 text-ink shadow-xl backdrop:bg-ink/50"
            >
              <h2 id={titleId} className="text-xl font-semibold">
                {participant
                  ? 'Biztosan visszavonod a jelentkezésedet?'
                  : 'Biztosan jelentkezel az eseményre?'}
              </h2>
              <p id={eventNameId} className="mt-2 wrap-anywhere text-muted">
                {event.name}
              </p>
              <div className="mt-6 flex flex-wrap justify-end gap-2">
                <Button
                  variant="secondary"
                  onClick={() => dialog.current?.close()}
                >
                  Mégse
                </Button>
                <Button
                  onClick={() => {
                    dialog.current?.close();
                    mutation.mutate(action);
                  }}
                >
                  {participant ? 'Igen, visszavonom' : 'Igen, jelentkezem'}
                </Button>
              </div>
            </dialog>
          </>
        ) : (
          <Link
            to="/bejelentkezes"
            state={{ returnTo: pathname, eventListState: state }}
            className="btn-primary"
          >
            Bejelentkezés a jelentkezéshez
          </Link>
        ))}
      {mutation.isSuccess && (
        <Alert tone="success">
          {mutation.variables === 'join'
            ? 'Sikeresen jelentkeztél az eseményre.'
            : 'Visszavontad a jelentkezésedet.'}
        </Alert>
      )}
      {mutation.isError && (
        <Alert tone="error">
          {mutation.error instanceof TypeError
            ? 'A kapcsolat megszakadt. Ellenőrizd a jelentkezés állapotát.'
            : mutation.error.message}
        </Alert>
      )}
    </div>
  );
}
