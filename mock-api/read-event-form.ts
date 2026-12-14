import type { IncomingMessage } from 'node:http';

const maxBodyBytes = 10 * 1024 * 1024;

export type EventFormImage =
  { source: 'url'; url: string } | { source: 'file'; file: File };

function parseIsoDate(value: unknown) {
  if (typeof value !== 'string') return;
  const date = new Date(value);
  if (Number.isFinite(date.getTime()) && date.toISOString() === value) {
    return value;
  }
}

function isImageUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^https?:\/\//i.test(value) &&
    URL.canParse(value)
  );
}

function parseEventForm(form: FormData, mode: 'create' | 'update') {
  const name = form.get('name');
  const description = form.get('description');
  const location = form.get('location');
  const startsAt = parseIsoDate(form.get('startsAt'));
  const end = form.get('endsAt');
  const endsAt = parseIsoDate(end);
  const capacityInput = form.get('capacity');
  const capacity =
    typeof capacityInput === 'string' && capacityInput.trim() !== ''
      ? Number(capacityInput)
      : undefined;

  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof description !== 'string' ||
    !description.trim() ||
    typeof location !== 'string' ||
    !location.trim() ||
    !startsAt ||
    (end !== null && end !== '' && !endsAt) ||
    (endsAt && Date.parse(endsAt) < Date.parse(startsAt)) ||
    (capacityInput !== null && typeof capacityInput !== 'string') ||
    (capacity !== undefined &&
      (!Number.isSafeInteger(capacity) || capacity < 1))
  ) {
    return;
  }

  const details = {
    name: name.trim(),
    description: description.trim(),
    location: location.trim(),
    startsAt,
    endsAt,
    capacity,
  };
  const source = form.get('imageSource');
  const imageUrl = form.get('imageUrl');
  const imageFile = form.get('imageFile');
  if (
    mode === 'update' &&
    source === null &&
    imageUrl === null &&
    imageFile === null
  ) {
    return { ...details, image: undefined };
  }
  if (source === 'url' && isImageUrl(imageUrl) && imageFile === null) {
    return { ...details, image: { source: 'url' as const, url: imageUrl } };
  }
  if (
    source === 'file' &&
    imageUrl === null &&
    imageFile &&
    typeof imageFile !== 'string' &&
    imageFile.size > 0 &&
    /^image\/[a-z\d][a-z\d.+-]*$/i.test(imageFile.type)
  ) {
    return { ...details, image: { source: 'file' as const, file: imageFile } };
  }
}

export async function readEventForm(
  request: IncomingMessage,
  mode: 'create' | 'update' = 'create',
) {
  const contentType = request.headers['content-type'];
  if (!contentType || !/^multipart\/form-data\s*;/i.test(contentType)) {
    return { error: 'invalid_request' } as const;
  }

  const chunks: Buffer[] = [];
  let bytes = 0;
  try {
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      bytes += chunk.length;
      if (bytes > maxBodyBytes) {
        request.resume();
        return { error: 'payload_too_large' } as const;
      }
      chunks.push(chunk);
    }

    const form = await new Response(Buffer.concat(chunks), {
      headers: { 'Content-Type': contentType },
    }).formData();
    const event = parseEventForm(form, mode);
    if (event) return { event } as const;
  } catch {
    return { error: 'invalid_request' } as const;
  }
  return { error: 'invalid_request' } as const;
}
