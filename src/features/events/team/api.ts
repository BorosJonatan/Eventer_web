import { queryOptions } from '@tanstack/react-query';

import { SessionExpiredError } from '../api';
import type {
  EventTeamMember,
  InvitationDecision,
  InvitationRole,
  PendingInvitation,
  ReceivedInvitation,
} from './types';

const errorMessages: Record<string, string> = {
  invalid_request: 'Ellenőrizd az e-mail-címet és a kiválasztott szerepet.',
  recipient_not_found: 'Ehhez az e-mail-címhez nem található Eventer-fiók.',
  already_on_team: 'Ez a fiók már tagja az eseménycsapatnak.',
  invitation_pending: 'Ennek a fióknak már van függő meghívója az eseményhez.',
  invitation_closed: 'A meghívó már lezárult.',
  invitation_not_found: 'A meghívó már nem érhető el.',
  event_not_found: 'Az esemény már nem érhető el.',
  forbidden: 'Nincs jogosultságod ehhez a művelethez.',
};

async function request(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...(init?.body && { 'Content-Type': 'application/json' }),
    },
  }).catch((error: unknown) => {
    if (init?.signal?.aborted) throw error;
    throw new Error('Nem sikerült kapcsolódni a szerverhez. Próbáld újra.');
  });
  if (response.status === 401) throw new SessionExpiredError();
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = Object.hasOwn(errorMessages, body?.code)
      ? errorMessages[body.code]
      : undefined;
    throw new Error(
      message ?? 'A meghívókkal kapcsolatos művelet nem sikerült.',
    );
  }
  return response;
}

async function getList<Item>(
  path: string,
  signal: AbortSignal,
): Promise<Item[]> {
  const response = await request(path, { signal });
  const list: unknown = await response.json();
  if (!Array.isArray(list)) throw new Error('A listát nem sikerült betölteni.');
  return list;
}

const inboxPath = '/users/me/invitations';

function eventPath(eventId: string) {
  return `/events/${encodeURIComponent(eventId)}`;
}

export function receivedInvitationsQuery(accountId: string) {
  return queryOptions({
    queryKey: ['received-invitations', accountId],
    queryFn: ({ signal }) => getList<ReceivedInvitation>(inboxPath, signal),
    retry: false,
  });
}

export function eventTeamQuery(eventId: string, accountId: string) {
  return queryOptions({
    queryKey: ['event-team', eventId, accountId],
    queryFn: ({ signal }) =>
      getList<EventTeamMember>(`${eventPath(eventId)}/team`, signal),
    retry: false,
  });
}

export function eventInvitationsQuery(eventId: string, accountId: string) {
  return queryOptions({
    queryKey: ['event-invitations', eventId, accountId],
    queryFn: ({ signal }) =>
      getList<PendingInvitation>(`${eventPath(eventId)}/invitations`, signal),
    retry: false,
  });
}

export async function sendInvitation(
  eventId: string,
  email: string,
  role: InvitationRole,
) {
  const path = eventPath(eventId);
  const search = new URLSearchParams({ email });
  const response = await request(`${path}/invitee?${search}`);
  const recipient = await response.json();
  if (typeof recipient?.id !== 'string' || recipient.id === '') {
    throw new Error('A címzett fiókját nem sikerült azonosítani.');
  }
  await request(`${path}/user/${encodeURIComponent(recipient.id)}`, {
    method: 'POST',
    body: JSON.stringify({ role }),
  });
}

export async function revokeInvitation(eventId: string, invitationId: string) {
  await request(
    `${eventPath(eventId)}/invitations/${encodeURIComponent(invitationId)}`,
    {
      method: 'DELETE',
    },
  );
}

export async function answerInvitation(
  invitationId: string,
  decision: InvitationDecision,
) {
  await request(`${inboxPath}/${encodeURIComponent(invitationId)}`, {
    method: 'PUT',
    body: JSON.stringify({ decision }),
  });
}
