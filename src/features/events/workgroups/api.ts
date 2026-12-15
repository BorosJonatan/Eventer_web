import { queryOptions } from '@tanstack/react-query';

import { SessionExpiredError } from '../api';
import type { EventWorkgroups, NewWorkgroup, Workgroup } from './types';

export class WorkgroupRequestError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

async function requestWorkgroups(path: string, init?: RequestInit) {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body && { 'Content-Type': 'application/json' }),
      },
      credentials: 'same-origin',
    });
  } catch {
    throw new WorkgroupRequestError('Nem sikerült kapcsolódni a szerverhez.');
  }
  if (response.status === 401) throw new SessionExpiredError();
  if (!response.ok) {
    const messages: Partial<Record<number, string>> = {
      400: 'Ellenőrizd a csoport nevét, a kiválasztott tagokat és jogokat.',
      403: 'Nincs jogosultságod ehhez a munkacsoportművelethez.',
      404: 'Az esemény vagy a munkacsoport már nem érhető el.',
    };
    throw new WorkgroupRequestError(
      messages[response.status] ?? 'A munkacsoportművelet nem sikerült.',
      response.status,
    );
  }
  return response;
}

export function eventWorkgroupsQuery(eventId: string, accountId: string) {
  return queryOptions({
    queryKey: ['event-workgroups', eventId, accountId],
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await requestWorkgroups(
        `/events/${encodeURIComponent(eventId)}/groups`,
        { signal },
      );
      const data: EventWorkgroups = await response.json();
      if (!Array.isArray(data?.groups) || !Array.isArray(data?.people)) {
        throw new WorkgroupRequestError(
          'A munkacsoportokat nem sikerült betölteni.',
        );
      }
      return data;
    },
  });
}

export type WorkgroupChange =
  | { kind: 'create'; values: NewWorkgroup }
  | { kind: 'members'; groupId: string; memberIds: string[] };

export async function saveWorkgroup(eventId: string, change: WorkgroupChange) {
  const response =
    change.kind === 'create'
      ? await requestWorkgroups('/groups', {
          method: 'POST',
          body: JSON.stringify({ eventId, ...change.values }),
        })
      : await requestWorkgroups(
          `/groups/${encodeURIComponent(change.groupId)}`,
          {
            method: 'PUT',
            body: JSON.stringify({ memberIds: change.memberIds }),
          },
        );
  const group: Workgroup = await response.json();
  if (typeof group?.id !== 'string' || group.kind !== 'custom') {
    throw new WorkgroupRequestError('Nem sikerült visszaigazolni a mentést.');
  }
  return group;
}
