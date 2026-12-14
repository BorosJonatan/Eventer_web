export const eventPermissions = {
  viewSettings: 'event.settings.view',
  editSettings: 'event.settings.edit',
  deleteEvent: 'event.delete',
} as const;

export type EventPermission =
  (typeof eventPermissions)[keyof typeof eventPermissions];
