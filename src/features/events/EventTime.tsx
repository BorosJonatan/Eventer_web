const formatter = new Intl.DateTimeFormat('hu-HU', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Budapest',
});

export function EventTime({ value }: { value: string }) {
  return <time dateTime={value}>{formatter.format(new Date(value))}</time>;
}
