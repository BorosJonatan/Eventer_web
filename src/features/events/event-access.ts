import type { EventPermission } from './event-permissions';
import type { EventPublic } from './types';

export function getEventAccess(
  accountId: string | undefined,
  {
    viewerRole,
    viewerPermissions,
  }: Pick<EventPublic, 'viewerRole' | 'viewerPermissions'>,
) {
  const signedIn = Boolean(accountId);
  const isOrganizer = viewerRole === 'admin' || viewerRole === 'leader';

  return {
    canOpenWorkspace:
      signedIn &&
      (isOrganizer || viewerRole === 'helper' || viewerRole === 'participant'),
    canSeeOrganizerSummary: signedIn && isOrganizer,
    hasPermission: (permission: EventPermission) =>
      signedIn && (viewerPermissions?.includes(permission) ?? false),
  };
}
