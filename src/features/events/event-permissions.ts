export const eventPermissions = {
  viewSettings: 'event.settings.view',
  editSettings: 'event.settings.edit',
  manageWorkgroups: 'event.groups.manage',
  manageTeam: 'event.team.manage',
  deleteEvent: 'event.delete',
} as const;

export type EventPermission =
  (typeof eventPermissions)[keyof typeof eventPermissions];
