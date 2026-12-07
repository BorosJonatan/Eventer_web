import type { ComponentProps } from 'react';

import { Panel } from '../ui/Panel';
import { StatusBadge } from '../ui/StatusBadge';

const dateFormatter = new Intl.DateTimeFormat('hu-HU', {
  dateStyle: 'long',
  timeZone: 'Europe/Budapest',
});

type EventCardProps = {
  name: string;
  date: string; // ISO date or date-time
  location: string;
  cover?: { src: string; alt?: string };
  status?: {
    label: string;
    tone?: ComponentProps<typeof StatusBadge>['tone'];
  };
};

export function EventCard({
  name,
  date,
  location,
  cover,
  status,
}: EventCardProps) {
  return (
    <article className={cover ? 'h-full' : undefined}>
      <Panel
        padded={false}
        className={`flex flex-col overflow-hidden ${cover ? 'h-full' : ''}`}
      >
        {cover && (
          <img
            src={cover.src}
            alt={cover.alt ?? ''}
            loading="lazy"
            decoding="async"
            className="aspect-video w-full shrink-0 bg-brand-soft object-cover"
          />
        )}
        <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
          <div className="space-y-1">
            <h3 className="text-lg leading-snug font-semibold break-words">
              {name}
            </h3>
            <p className="text-sm text-muted">
              <time dateTime={date}>
                {dateFormatter.format(new Date(date))}
              </time>
            </p>
            <p className="text-sm text-muted break-words">{location}</p>
          </div>
          {status && (
            <div className="mt-auto">
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            </div>
          )}
        </div>
      </Panel>
    </article>
  );
}
