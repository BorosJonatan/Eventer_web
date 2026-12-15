export const workgroupPermissionCategories = [
  {
    id: 'registration',
    label: 'Regisztráció',
    permissions: [
      { id: 'registration.view', label: 'Jelentkezők megtekintése' },
      { id: 'registration.manage', label: 'Jelentkezések kezelése' },
    ],
  },
] as const;

export const workgroupPermissions = workgroupPermissionCategories.flatMap(
  (category) => category.permissions,
);
