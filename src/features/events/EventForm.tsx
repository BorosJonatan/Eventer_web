import { useState, type SubmitEvent } from 'react';

import { Button } from '../../components/ui/Button';
import { TextareaField } from '../../components/ui/TextareaField';
import { TextField } from '../../components/ui/TextField';
import { getLocalEventDate } from './event-form-dates';
import type { EventPublic } from './types';

type EventFormProps = {
  event?: EventPublic;
  disabled?: boolean;
  isSaving: boolean;
  onChange?: () => void;
  onSave: (fields: FormData) => void;
};

export function EventForm({
  event,
  disabled,
  isSaving,
  onChange,
  onSave,
}: EventFormProps) {
  const [startsAt, setStartsAt] = useState(getLocalEventDate(event?.startsAt));
  const [imageSource, setImageSource] = useState<'keep' | 'file' | 'url'>(
    event ? 'keep' : 'file',
  );

  function handleSubmit(submission: SubmitEvent<HTMLFormElement>) {
    submission.preventDefault();
    if (disabled || isSaving) return;

    const fields = new FormData(submission.currentTarget);
    if (imageSource === 'keep') fields.delete('imageSource');
    onSave(fields);
  }

  const name = (
    <TextField
      name="name"
      label="Esemény neve"
      defaultValue={event?.name}
      required
      pattern=".*\S.*"
    />
  );
  const location = (
    <TextField
      name="location"
      label="Helyszín"
      defaultValue={event?.location}
      required
      pattern=".*\S.*"
    />
  );
  const capacity = (
    <TextField
      name="capacity"
      label="Létszámkorlát (opcionális)"
      type="number"
      defaultValue={event?.capacity}
      min="1"
      step="1"
    />
  );
  const description = (
    <TextareaField
      name="description"
      label="Leírás"
      defaultValue={event?.description}
      required
      onChange={(change) => {
        const field = change.currentTarget;
        field.setCustomValidity(
          field.value && !field.value.trim() ? 'Adj meg leírást.' : '',
        );
      }}
    />
  );
  const image = (
    <fieldset className="grid min-w-0 gap-3">
      <legend className="mb-2 text-sm font-semibold">Esemény képe</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {event && (
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="imageSource"
              value="keep"
              checked={imageSource === 'keep'}
              onChange={() => setImageSource('keep')}
            />
            {event.coverImageUrl ? 'Meglévő kép megtartása' : 'Kép nélkül'}
          </label>
        )}
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="imageSource"
            value="file"
            checked={imageSource === 'file'}
            onChange={() => setImageSource('file')}
          />
          Fájlfeltöltés
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="imageSource"
            value="url"
            checked={imageSource === 'url'}
            onChange={() => setImageSource('url')}
          />
          Hivatkozás
        </label>
      </div>
      {imageSource === 'keep' && event?.coverImageUrl && (
        <img
          src={event.coverImageUrl}
          alt="Az esemény jelenlegi borítóképe"
          className="aspect-video w-48 rounded-control object-cover"
        />
      )}
      {imageSource === 'file' && (
        <TextField
          key="file"
          name="imageFile"
          label="Képfájl"
          type="file"
          accept="image/*"
          required
          onChange={(change) => {
            const field = change.currentTarget;
            const file = field.files?.[0];
            field.setCustomValidity(
              file && !file.type.startsWith('image/')
                ? 'Válassz képfájlt.'
                : '',
            );
          }}
        />
      )}
      {imageSource === 'url' && (
        <TextField
          key="url"
          name="imageUrl"
          label="Kép webcíme"
          type="url"
          pattern="https?://.+"
          required
          placeholder="https://…"
          title="Adj meg egy http:// vagy https:// kezdetű webcímet."
        />
      )}
    </fieldset>
  );

  return (
    <form
      className={event ? undefined : 'mt-6'}
      method="post"
      encType="multipart/form-data"
      onChange={onChange}
      onSubmit={handleSubmit}
    >
      <fieldset disabled={disabled || isSaving} className="grid min-w-0 gap-5">
        {event ? (
          <div className="grid gap-5 @min-[34rem]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(9rem,0.8fr)] @min-[34rem]:items-end">
            {name}
            {location}
            {capacity}
          </div>
        ) : (
          name
        )}

        <p className="text-sm text-muted">
          Az időpontokat az eszközöd időzónájában add meg (
          {Intl.DateTimeFormat().resolvedOptions().timeZone}).
        </p>
        <div
          className={
            event
              ? 'grid gap-5 @min-[28rem]:grid-cols-2'
              : 'grid gap-5 sm:grid-cols-2'
          }
        >
          <TextField
            name="startsAt"
            label="Kezdés"
            type="datetime-local"
            required
            step={event ? 'any' : undefined}
            value={startsAt}
            onChange={(change) => setStartsAt(change.currentTarget.value)}
          />
          <TextField
            name="endsAt"
            label="Befejezés (opcionális)"
            type="datetime-local"
            defaultValue={getLocalEventDate(event?.endsAt)}
            min={event ? undefined : startsAt || undefined}
            step={event ? 'any' : undefined}
          />
        </div>

        {event ? (
          <div className="grid items-start gap-5 @min-[34rem]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            {description}
            {image}
          </div>
        ) : (
          <>
            {description}
            {location}
            {capacity}
            {image}
          </>
        )}
        <Button type="submit" className="justify-self-start">
          {isSaving ? 'Mentés folyamatban…' : event ? 'Mentés' : 'Létrehozás'}
        </Button>
      </fieldset>
    </form>
  );
}
