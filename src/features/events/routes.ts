import { eventPermissions } from './event-permissions';
import type { EventRole } from './types';

export const createEventPath = '/esemeny/letrehozas';

export const eventSections = {
  overview: { path: 'attekintes', label: 'Áttekintés' },
  settings: {
    path: 'beallitasok',
    label: 'Eseménybeállítások',
    requiredPermission: eventPermissions.viewSettings,
  },
  team: {
    path: 'esemenycsapat',
    label: 'Eseménycsapat',
    requiredPermission: eventPermissions.manageTeam,
  },
};

export const workgroupsSection = {
  path: 'munkacsoportok',
  label: 'Munkacsoportok',
  requiredPermission: eventPermissions.manageWorkgroups,
};

export const invitationsSection = { path: 'meghivok', label: 'Meghívók' };

export function eventDetailsPath(eventId: string) {
  return `/esemeny/${encodeURIComponent(eventId)}`;
}

export function eventOverviewPath(eventId: string) {
  return `${eventDetailsPath(eventId)}/${eventSections.overview.path}`;
}

export function eventSettingsPath(eventId: string) {
  return `${eventDetailsPath(eventId)}/${eventSections.settings.path}`;
}

export function eventTeamPath(eventId: string) {
  return `${eventDetailsPath(eventId)}/${eventSections.team.path}`;
}

export function isEventPagePath(path: string) {
  const match =
    /^\/esemeny\/[^/\\?#]+(?:\/([^/\\?#]+)(?:\/([^/\\?#]+))?)?\/?$/.exec(path);
  if (!match) return false;
  const [, sectionPath, subpagePath] = match;
  if (subpagePath) {
    return (
      (sectionPath === eventSections.settings.path &&
        subpagePath === workgroupsSection.path) ||
      (sectionPath === eventSections.team.path &&
        subpagePath === invitationsSection.path)
    );
  }
  return (
    !sectionPath ||
    Object.values(eventSections).some((section) => section.path === sectionPath)
  );
}

export function readEventId(pathname: string) {
  const segment = pathname.split('/')[2]; // /esemeny/:eventId
  if (!segment) return;

  try {
    // Decode the ID once, including when a subpage follows it.
    return decodeURIComponent(segment);
  } catch {
    return;
  }
}

export const personalLists = {
  admin: {
    path: '/sajat-esemenyek',
    title: 'Saját események',
    back: 'Vissza a saját eseményekhez',
    empty: 'Még nem hoztál létre eseményt.',
  },
  participant: {
    path: '/jelentkezeseim',
    title: 'Jelentkezéseim',
    back: 'Vissza a jelentkezéseimhez',
    empty: 'Még egy eseményre sem jelentkeztél.',
  },
} satisfies Record<
  EventRole,
  { path: string; title: string; back: string; empty: string }
>;
