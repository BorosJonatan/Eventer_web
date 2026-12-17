import type {
  EventTeamMember,
  InvitationRole,
} from '../src/features/events/team/types.ts';
import type { StoredEvent } from './routes/public-events.ts';

export function getTeamRole(record: StoredEvent, accountId: string) {
  if (record.ownerId === accountId) return 'admin';
  if (record.leaderIds?.has(accountId)) return 'leader';
  if (record.helpers?.some((helper) => helper.id === accountId))
    return 'helper';
}

export function listEventTeam(
  record: StoredEvent,
  getName: (id: string) => string,
) {
  const people = new Map<string, EventTeamMember>();
  if (record.ownerId) {
    const id = record.ownerId;
    people.set(id, { id, name: getName(id), role: 'admin' });
  }
  for (const id of record.leaderIds ?? []) {
    if (!people.has(id)) {
      people.set(id, { id, name: getName(id), role: 'leader' });
    }
  }
  for (const helper of record.helpers ?? []) {
    if (!people.has(helper.id)) {
      people.set(helper.id, { ...helper, role: 'helper' });
    }
  }
  return people;
}

export function addEventTeamMember(
  record: StoredEvent,
  member: { id: string; name: string; role: InvitationRole },
) {
  // The demo events can share their initial team. Give each edited event its own copy.
  if (member.role === 'leader') {
    record.leaderIds = new Set([...(record.leaderIds ?? []), member.id]);
  } else {
    record.helpers = [
      ...(record.helpers ?? []),
      { id: member.id, name: member.name },
    ];
  }
  record.participants.delete(member.id);
}
