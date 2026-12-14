export function getLocalEventDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  const localTime = date.getTime() - date.getTimezoneOffset() * 60_000;
  const dateTime = new Date(localTime).toISOString().slice(0, -1);
  if (dateTime.endsWith(':00.000')) return dateTime.slice(0, -7);
  return dateTime.replace(/\.?0+$/, '');
}
