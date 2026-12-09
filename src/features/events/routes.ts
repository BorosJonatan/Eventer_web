import type { EventRole } from './types';

export const createEventPath = '/esemeny/letrehozas';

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
