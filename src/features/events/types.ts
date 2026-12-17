export type EventRole = 'admin' | 'participant';
export type EventViewerRole = EventRole | 'leader' | 'helper';

export type EventListItem = {
  id: string;
  name: string;
  startsAt: string;
  endsAt?: string;
  location: string;
  status: 'published' | 'cancelled' | 'ended';
  pricing: 'free' | 'paid' | 'unconfigured';
  coverImageUrl?: string;
  viewerRole?: EventViewerRole | null;
};

export type EventList = {
  items: EventListItem[];
  pagination: { itemsReturned: number; nextCursor: string | null };
};

export type EventPublic = EventListItem & {
  viewerPermissions?: readonly string[];
  isFull?: boolean;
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

export type EventDetail = EventPublic & { isMock: boolean };
