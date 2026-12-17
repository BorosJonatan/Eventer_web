import type { EventPublic } from '../../src/features/events/types.ts';

export type MockPublicEvent = Omit<
  EventPublic,
  'registration' | 'viewerRole' | 'viewerPermissions' | 'isFull'
> & {
  registration?: Omit<NonNullable<EventPublic['registration']>, 'phase'>;
};

function eventTime(daysAhead: number, hour: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

export const publicEvents: MockPublicEvent[] = [
  {
    id: 'kreativ-napok',
    name: 'Kreatív Napok',
    startsAt: eventTime(7, 8),
    endsAt: eventTime(7, 15),
    location: 'Fővárosi Kulturális Központ, Budapest',
    status: 'published',
    pricing: 'free',
    coverImageUrl: '/mock-covers/kreativ-napok.jpg',
    description:
      'Egész napos alkotói találkozó műhelyekkel és beszélgetésekkel.',
    contactEmail: 'kreativ-napok@example.com',
    registration: { opensAt: eventTime(-7, 8), deadlineAt: eventTime(7, 8) },
    seminarsEnabled: true,
  },
  {
    id: 'design-workshop',
    name: 'Design Workshop',
    startsAt: eventTime(14, 9),
    endsAt: eventTime(14, 14),
    location: 'Belvárosi Alkotóműhely, Debrecen',
    status: 'published',
    pricing: 'paid',
    coverImageUrl: '/mock-covers/design-workshop.jpg',
    description:
      'Gyakorlati workshop tervezőknek és a design iránt érdeklődőknek.',
    contactEmail: 'design-workshop@example.com',
    registration: { opensAt: eventTime(7, 9), deadlineAt: eventTime(14, 9) },
    seminarsEnabled: false,
  },
  {
    id: 'varosi-forum',
    name: 'Városi Fórum',
    startsAt: eventTime(21, 14),
    endsAt: eventTime(21, 17),
    location: 'Városi Közösségi Ház, Szeged',
    status: 'cancelled',
    pricing: 'free',
    coverImageUrl: '/mock-covers/varosi-forum.jpg',
    contactEmail: 'varosi-forum@example.com',
    registration: { opensAt: eventTime(-7, 14), deadlineAt: eventTime(21, 14) },
    seminarsEnabled: false,
  },
];

export function getStarterEventDetails() {
  return {
    name: 'Mintaesemény',
    description:
      'A mock regisztrációhoz automatikusan létrehozott próbaesemény.',
    location: publicEvents[0].location,
    coverImageUrl: publicEvents[0].coverImageUrl,
    startsAt: eventTime(7, 8),
    endsAt: eventTime(7, 15),
  };
}
