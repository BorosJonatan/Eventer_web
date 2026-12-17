import type { EventViewerRole } from './types';

const roleLabels = {
  admin: 'Admin',
  leader: 'Vezető',
  helper: 'Segítő',
  participant: 'Jelentkeztél',
} satisfies Record<EventViewerRole, string>;

export function getEventRoleBadge(role?: EventViewerRole | null) {
  if (role && Object.hasOwn(roleLabels, role)) {
    return { label: roleLabels[role], tone: 'success' } as const;
  }
}
