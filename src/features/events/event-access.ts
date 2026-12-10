import type { EventRole } from './types';

export function getEventAccess(
  accountId: string | undefined,
  role?: EventRole | null,
) {
  const isOrganizer = Boolean(accountId) && role === 'admin';
  const isParticipant = Boolean(accountId) && role === 'participant';

  return {
    canOpenWorkspace: isOrganizer || isParticipant,
    canSeeOrganizerSummary: isOrganizer,
  };
}
