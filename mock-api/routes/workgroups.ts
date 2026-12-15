import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';

import { workgroupPermissions } from '../../src/features/events/workgroups/permissions.ts';
import type {
  EventWorkgroups,
  Workgroup,
  WorkgroupPerson,
} from '../../src/features/events/workgroups/types.ts';
import {
  isSameOrigin,
  sendAuthenticationRequired,
  sendForbiddenOrigin,
} from '../middleware/auth.ts';
import { readJsonBody } from '../read-json-body.ts';
import { sendMockJson } from '../send-json.ts';
import type { StoredEvent } from './public-events.ts';

const builtInNames = { admin: 'Admin', leader: 'Vezetők' } as const;
type BuiltInRole = keyof typeof builtInNames;
const allowedPermissions = new Set<string>(
  workgroupPermissions.map(({ id }) => id),
);

function builtInId(eventId: string, role: BuiltInRole) {
  return `${eventId}:${role}`;
}

function getRoster(record: StoredEvent, getName: (id: string) => string) {
  const people = new Map<string, WorkgroupPerson>();
  if (record.ownerId) {
    const id = record.ownerId;
    people.set(id, { id, name: getName(id), role: 'admin' });
  }
  for (const id of record.leaderIds ?? []) {
    if (!people.has(id))
      people.set(id, { id, name: getName(id), role: 'leader' });
  }
  for (const helper of record.helpers ?? []) {
    if (!people.has(helper.id))
      people.set(helper.id, { ...helper, role: 'helper' });
  }
  return people;
}

function listGroups(
  record: StoredEvent,
  people: WorkgroupPerson[],
): EventWorkgroups {
  const builtInGroups: Workgroup[] = (['admin', 'leader'] as const).map(
    (role) => ({
      id: builtInId(record.event.id, role),
      name: builtInNames[role],
      kind: role,
      memberIds: people
        .filter((person) => person.role === role)
        .map(({ id }) => id),
      permissionIds: [],
    }),
  );
  return { groups: [...builtInGroups, ...(record.workgroups ?? [])], people };
}

function error(response: ServerResponse, status: number, code: string) {
  sendMockJson(response, status, { code });
}

function isAllowedList(
  value: unknown,
  isAllowed: (id: string) => boolean,
): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((id) => typeof id === 'string' && isAllowed(id))
  );
}

export function workgroupsMiddleware({
  events,
  getSessionAccount,
  getAccountName,
  canManage,
}: {
  events: ReadonlyMap<string, StoredEvent>;
  getSessionAccount: (
    request: IncomingMessage,
  ) => { id: string; username?: string } | undefined;
  getAccountName?: (id: string) => string | undefined;
  canManage: (record: StoredEvent, accountId: string) => boolean;
}): Connect.NextHandleFunction {
  return (request, response, next) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const listPath =
      request.method === 'GET' && /^\/events\/([^/]+)\/groups$/.exec(pathname);
    const updatePath =
      request.method === 'PUT' && /^\/groups\/([^/]+)$/.exec(pathname);
    const creating = request.method === 'POST' && pathname === '/groups';
    if (!listPath && !updatePath && !creating) return next();

    async function handle() {
      if (!listPath && !isSameOrigin(request))
        return sendForbiddenOrigin(response);
      const account = getSessionAccount(request);
      if (!account) return sendAuthenticationRequired(response);

      let eventId: string | undefined;
      let groupId: string | undefined;
      try {
        if (listPath) eventId = decodeURIComponent(listPath[1]);
        if (updatePath) groupId = decodeURIComponent(updatePath[1]);
      } catch {
        return error(response, 400, 'invalid_request');
      }

      const getName = (id: string) =>
        getAccountName?.(id) ??
        (account.id === id ? account.username : undefined) ??
        id;
      if (eventId !== undefined) {
        const record = events.get(eventId);
        if (!record) return error(response, 404, 'not_found');
        if (!canManage(record, account.id))
          return error(response, 403, 'forbidden');
        return sendMockJson(
          response,
          200,
          listGroups(record, [...getRoster(record, getName).values()]),
        );
      }

      const body = await readJsonBody(request);
      if (response.destroyed) return;
      const currentAccount = getSessionAccount(request);
      if (!currentAccount) return sendAuthenticationRequired(response);
      if (typeof body !== 'object' || body === null || !('memberIds' in body)) {
        return error(response, 400, 'invalid_request');
      }

      const record = creating
        ? 'eventId' in body && typeof body.eventId === 'string'
          ? events.get(body.eventId)
          : undefined
        : [...events.values()].find(
            ({ event, workgroups }) =>
              groupId === builtInId(event.id, 'admin') ||
              groupId === builtInId(event.id, 'leader') ||
              workgroups?.some(({ id }) => id === groupId),
          );
      if (!record) return error(response, 404, 'not_found');
      if (!canManage(record, currentAccount.id))
        return error(response, 403, 'forbidden');
      const roster = getRoster(record, getName);
      if (!isAllowedList(body.memberIds, (id) => roster.has(id))) {
        return error(response, 400, 'invalid_members');
      }
      const memberIds = [...new Set(body.memberIds)];

      if (creating) {
        if (
          !('name' in body) ||
          typeof body.name !== 'string' ||
          !body.name.trim() ||
          !('permissionIds' in body) ||
          !isAllowedList(body.permissionIds, (id) => allowedPermissions.has(id))
        ) {
          return error(response, 400, 'invalid_request');
        }
        const group: Workgroup = {
          id: randomUUID(),
          kind: 'custom',
          name: body.name.trim(),
          memberIds,
          permissionIds: [...new Set(body.permissionIds)],
        };
        (record.workgroups ??= []).push(group);
        return sendMockJson(response, 201, group);
      }

      const group = record.workgroups?.find(({ id }) => id === groupId);
      if (!group || group.kind !== 'custom')
        return error(response, 403, 'read_only_group');
      if (Object.keys(body).length !== 1)
        return error(response, 400, 'invalid_request');
      group.memberIds = memberIds;
      return sendMockJson(response, 200, group);
    }

    void handle().catch(next);
  };
}
