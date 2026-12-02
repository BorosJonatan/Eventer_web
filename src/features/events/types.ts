export type EventListItem = {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  location: string;
  status: 'published' | 'cancelled' | 'ended';
  pricing: 'free' | 'paid' | 'unconfigured';
  coverImageUrl?: string;
};

export type EventList = {
  items: EventListItem[];
  pagination: { itemsReturned: number; nextCursor: string | null };
};
