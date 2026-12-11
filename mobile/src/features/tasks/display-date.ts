export function accountDate(timeZone = 'Asia/Ho_Chi_Minh', value = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(value);
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value).join('-');
}
export function dateLabel(date: string) {
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(date + 'T00:00:00Z'));
}
export function shortDate(date: string) { return date.split('-').reverse().join('/'); }
export function accountTime(timeZone = 'Asia/Ho_Chi_Minh') {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
}
