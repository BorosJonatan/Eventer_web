import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';

import {
  isInvitationRole,
  type InvitationDecision,
  type PendingInvitation,
  type ReceivedInvitation,
} from '../../src/features/events/team/types.ts';
import {
  addEventTeamMember,
  getTeamRole,
  listEventTeam,
} from '../event-team.ts';
import {
  isSameOrigin,
  sendAuthenticationRequired,
  sendForbiddenOrigin,
} from '../middleware/auth.ts';
import { readJsonBody } from '../read-json-body.ts';
import { sendMockJson } from '../send-json.ts';
import type { StoredEvent } from './public-events.ts';

export type StoredInvitation = PendingInvitation & {
  userId: string;
  status: 'pending' | 'revoked' | InvitationDecision;
};

type Account = { id: string; username?: string };

function sendError(response: ServerResponse, status: number, code: string) {
  sendMockJson(response, status, { code });
}

function pendingInvitations(record: StoredEvent) {
  return (record.invitations ?? []).filter(
    ({ status }) => status === 'pending',
  );
}

function listInbox(events: Iterable<StoredEvent>, userId: string) {
  const inbox: ReceivedInvitation[] = [];
  for (const record of events) {
    const { id, name, startsAt } = record.event;
    for (const invitation of pendingInvitations(record)) {
      if (invitation.userId === userId) {
        inbox.push({
          id: invitation.id,
          role: invitation.role,
          event: { id, name, startsAt },
        });
      }
    }
  }
  return inbox.sort((first, second) =>
    first.event.startsAt.localeCompare(second.event.startsAt),
  );
}

function respondToInvitation(
  events: Iterable<StoredEvent>,
  invitationId: string,
  account: Account,
  body: unknown,
  response: ServerResponse,
) {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('decision' in body) ||
    (body.decision !== 'accepted' && body.decision !== 'declined')
  ) {
    return sendError(response, 400, 'invalid_request');
  }

  for (const record of events) {
    const invitation = record.invitations?.find(
      ({ id, userId }) => id === invitationId && userId === account.id,
    );
    if (!invitation) continue;

    if (invitation.status === body.decision) {
      return sendMockJson(response, 200, { status: invitation.status });
    }
    if (invitation.status !== 'pending') {
      return sendError(response, 409, 'invitation_closed');
    }
    if (body.decision === 'accepted') {
      if (getTeamRole(record, account.id)) {
        return sendError(response, 409, 'already_on_team');
      }
      addEventTeamMember(record, {
        id: account.id,
        name: account.username ?? invitation.email,
        role: invitation.role,
      });
    }
    invitation.status = body.decision;
    return sendMockJson(response, 200, { status: invitation.status });
  }

  return sendError(response, 404, 'invitation_not_found');
}

export function eventInvitationsMiddleware({
  events,
  getSessionAccount,
  getAccountName,
  getAccountById,
  getAccountByEmail,
  canManage,
}: {
  events: ReadonlyMap<string, StoredEvent>;
  getSessionAccount: (request: IncomingMessage) => Account | undefined;
  getAccountName: (id: string) => string | undefined;
  getAccountById?: (id: string) => { id: string; email: string } | undefined;
  getAccountByEmail?: (
    email: string,
  ) => { id: string; email: string } | undefined;
  canManage: (record: StoredEvent, accountId: string) => boolean;
}): Connect.NextHandleFunction {
  return (request, response, next) => {
    const { method } = request;
    const url = new URL(request.url ?? '/', 'http://localhost');
    const { pathname } = url;
    const inbox = method === 'GET' && pathname === '/users/me/invitations';
    const reply =
      method === 'PUT' && /^\/users\/me\/invitations\/([^/]+)$/.exec(pathname);
    const team = method === 'GET' && /^\/events\/([^/]+)\/team$/.exec(pathname);
    const list =
      method === 'GET' && /^\/events\/([^/]+)\/invitations$/.exec(pathname);
    const lookup =
      method === 'GET' && /^\/events\/([^/]+)\/invitee$/.exec(pathname);
    const create =
      method === 'POST' && /^\/events\/([^/]+)\/user\/([^/]+)$/.exec(pathname);
    const revoke =
      method === 'DELETE' &&
      /^\/events\/([^/]+)\/invitations\/([^/]+)$/.exec(pathname);
    const eventRoute = team || list || lookup || create || revoke;
    if (!inbox && !reply && !eventRoute) return next();

    async function handle() {
      if (method !== 'GET' && !isSameOrigin(request)) {
        return sendForbiddenOrigin(response);
      }
      if (!getSessionAccount(request))
        return sendAuthenticationRequired(response);

      const body = create || reply ? await readJsonBody(request) : undefined;
      if (response.destroyed) return;
      const account = getSessionAccount(request);
      if (!account) return sendAuthenticationRequired(response);

      let eventId: string | undefined;
      let resourceId: string | undefined;
      try {
        if (eventRoute) eventId = decodeURIComponent(eventRoute[1]);
        const resource = reply ? reply[1] : eventRoute && eventRoute[2];
        if (resource) resourceId = decodeURIComponent(resource);
      } catch {
        return sendError(response, 400, 'invalid_request');
      }

      if (inbox)
        return sendMockJson(
          response,
          200,
          listInbox(events.values(), account.id),
        );
      if (reply && resourceId) {
        return respondToInvitation(
          events.values(),
          resourceId,
          account,
          body,
          response,
        );
      }

      const record = eventId && events.get(eventId);
      if (!record) return sendError(response, 404, 'event_not_found');
      if (!canManage(record, account.id))
        return sendError(response, 403, 'forbidden');

      if (team) {
        const people = listEventTeam(record, (id) => getAccountName(id) ?? id);
        return sendMockJson(response, 200, [...people.values()]);
      }
      if (list) {
        const invitations = pendingInvitations(record).map(
          ({ id, email, role }) => ({ id, email, role }),
        );
        return sendMockJson(response, 200, invitations.reverse());
      }
      if (lookup) {
        const email = url.searchParams.get('email')?.trim();
        if (!email) return sendError(response, 400, 'invalid_request');
        const recipient = getAccountByEmail?.(email);
        if (!recipient) return sendError(response, 404, 'recipient_not_found');
        return sendMockJson(response, 200, { id: recipient.id });
      }
      if (revoke) {
        const invitation = record.invitations?.find(
          ({ id }) => id === resourceId,
        );
        if (!invitation)
          return sendError(response, 404, 'invitation_not_found');
        if (
          invitation.status !== 'pending' &&
          invitation.status !== 'revoked'
        ) {
          return sendError(response, 409, 'invitation_closed');
        }
        invitation.status = 'revoked';
        return sendMockJson(response, 200, { status: invitation.status });
      }

      if (
        typeof body !== 'object' ||
        body === null ||
        !('role' in body) ||
        !isInvitationRole(body.role)
      ) {
        return sendError(response, 400, 'invalid_request');
      }
      const recipient = resourceId ? getAccountById?.(resourceId) : undefined;
      if (!recipient) return sendError(response, 404, 'recipient_not_found');
      if (getTeamRole(record, recipient.id))
        return sendError(response, 409, 'already_on_team');
      if (
        pendingInvitations(record).some(({ userId }) => userId === recipient.id)
      ) {
        return sendError(response, 409, 'invitation_pending');
      }

      const invitation: StoredInvitation = {
        id: randomUUID(),
        userId: recipient.id,
        email: recipient.email,
        role: body.role,
        status: 'pending',
      };
      (record.invitations ??= []).push(invitation);
      return sendMockJson(response, 201, { id: invitation.id });
    }

    void handle().catch(next);
  };
}
