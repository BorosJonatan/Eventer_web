import type { EventListItem } from '../../src/features/events/types.ts';

function eventTime(daysAhead: number, hour: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString();
}

export const publicEvents: EventListItem[] = [
  {
    id: 'kreativ-napok',
    name: 'Kreatív Napok',
    startsAt: eventTime(7, 8),
    endsAt: eventTime(7, 15),
    location: 'Fővárosi Kulturális Központ, Budapest',
    status: 'published',
    pricing: 'free',
    coverImageUrl: '/mock-covers/kreativ-napok.jpg',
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
  },
];
