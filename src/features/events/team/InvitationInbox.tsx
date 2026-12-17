import {
  useMutation,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useId, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router';

import { Alert } from '../../../components/ui/Alert';
import { Button } from '../../../components/ui/Button';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { sessionQuery } from '../../auth/session-query';
import { SessionExpiredError } from '../api';
import { EventTime } from '../EventTime';
import { invalidateEventLists } from '../event-query';
import { eventDetailsPath } from '../routes';
import { answerInvitation, receivedInvitationsQuery } from './api';
import {
  invitationRoleLabels,
  type InvitationDecision,
  type ReceivedInvitation,
} from './types';

export function InvitationInbox({
  dialog,
  inbox,
  accountId,
  onClose,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  inbox: UseQueryResult<ReceivedInvitation[]>;
  accountId: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  const [showReplyFeedback, setShowReplyFeedback] = useState(false);
  const client = useQueryClient();
  const reply = useMutation({
    mutationFn: ({
      invitation,
      decision,
    }: {
      invitation: ReceivedInvitation;
      decision: InvitationDecision;
    }) => answerInvitation(invitation.id, decision),
    onSuccess: () => {
      if (dialog.current?.open) closeButton.current?.focus();
    },
    onError: (error) => {
      if (error instanceof SessionExpiredError) {
        void client.invalidateQueries({ queryKey: sessionQuery.queryKey });
      }
    },
    onSettled: async (_result, _error, { invitation, decision }) => {
      const eventId = invitation.event.id;
      const refreshes: Promise<unknown>[] = [
        client.invalidateQueries({
          queryKey: receivedInvitationsQuery(accountId).queryKey,
        }),
        client.invalidateQueries({ queryKey: ['event-invitations', eventId] }),
      ];
      if (decision === 'accepted') {
        refreshes.push(
          client.invalidateQueries({ queryKey: ['public-event', eventId] }),
          client.invalidateQueries({ queryKey: ['event-team', eventId] }),
          client.invalidateQueries({ queryKey: ['event-workgroups', eventId] }),
          invalidateEventLists(client),
        );
      }
      await Promise.all(refreshes);
    },
  });

  function respond(
    invitation: ReceivedInvitation,
    decision: InvitationDecision,
  ) {
    setShowReplyFeedback(true);
    reply.mutate({ invitation, decision });
  }

  return (
    <dialog
      ref={dialog}
      onClose={() => {
        setShowReplyFeedback(false);
        onClose();
      }}
      aria-labelledby={titleId}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100%-2rem))] flex-col overflow-hidden rounded-panel border border-line bg-white text-ink shadow-xl open:flex backdrop:bg-ink/50"
    >
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-7">
        <h2 id={titleId} className="text-2xl font-semibold">
          Meghívóid
        </h2>
        <Button
          ref={closeButton}
          variant="secondary"
          aria-label="Meghívók bezárása"
          className="text-xl"
          onClick={() => dialog.current?.close()}
        >
          <span aria-hidden="true">×</span>
        </Button>
      </header>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4 sm:px-7 sm:py-5">
        {inbox.isPending && <p role="status">Meghívók betöltése…</p>}
        {inbox.isError && (
          <div className="mb-4">
            <Alert tone="error">Nem sikerült betölteni a meghívókat.</Alert>
            <Button
              className="mt-3"
              variant="secondary"
              disabled={inbox.isFetching}
              onClick={() => void inbox.refetch()}
            >
              Újrapróbálkozás
            </Button>
          </div>
        )}
        {showReplyFeedback && reply.isError && (
          <Alert tone="error" className="mb-4">
            {reply.error.message}
          </Alert>
        )}
        {showReplyFeedback && reply.isSuccess && (
          <Alert tone="success" className="mb-4">
            {reply.variables.decision === 'accepted'
              ? 'Elfogadtad a meghívót.'
              : 'Elutasítottad a meghívót.'}
          </Alert>
        )}
        {inbox.isSuccess && inbox.data.length === 0 && (
          <p className="text-muted">Nincs függő meghívód.</p>
        )}
        {Boolean(inbox.data?.length) && (
          <ul className="space-y-3">
            {inbox.data?.map((invitation) => (
              <li
                key={invitation.id}
                className="overflow-hidden rounded-control border border-line"
              >
                <Link
                  to={eventDetailsPath(invitation.event.id)}
                  className="block p-4 hover:bg-brand-soft/45 focus-visible:outline-offset-[-4px]"
                  onClick={(event) => {
                    if (
                      !event.metaKey &&
                      !event.ctrlKey &&
                      !event.altKey &&
                      !event.shiftKey
                    )
                      dialog.current?.close();
                  }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="min-w-0 text-lg font-semibold wrap-anywhere underline decoration-brand/45 underline-offset-3">
                      {invitation.event.name}
                    </h3>
                    <StatusBadge>
                      {invitationRoleLabels[invitation.role]}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    <EventTime value={invitation.event.startsAt} />
                  </p>
                </Link>
                <div className="grid grid-cols-2 gap-2 px-4 pb-4">
                  <Button
                    variant="secondary"
                    disabled={reply.isPending}
                    className="px-2"
                    onClick={() => respond(invitation, 'declined')}
                  >
                    Elutasítom
                  </Button>
                  <Button
                    disabled={reply.isPending}
                    className="px-2"
                    onClick={() => respond(invitation, 'accepted')}
                  >
                    Elfogadom
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
