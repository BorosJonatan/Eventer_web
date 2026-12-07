export type EventListItem = {
  id: string;
  name: string;
  startsAt: string;
  endsAt?: string;
  location: string;
  status: 'published' | 'cancelled' | 'ended';
  pricing: 'free' | 'paid' | 'unconfigured';
  coverImageUrl?: string;
};

export type EventList = {
  items: EventListItem[];
  pagination: { itemsReturned: number; nextCursor: string | null };
};

export type EventPublic = EventListItem & {
  contactEmail?: string;
  description?: string;
  capacity?: number;
  registration?: {
    opensAt: string;
    deadlineAt: string;
    phase: 'scheduled' | 'open' | 'closed';
  };
  seminarsEnabled: boolean;
};
