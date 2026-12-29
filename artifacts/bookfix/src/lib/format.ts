const LOCALE = 'ar-SA-u-ca-gregory-nu-latn';
const TIME_ZONE = 'Asia/Riyadh';

const numberFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
});
const dayKeyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const timeKeyFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const weekdayFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, weekday: 'short' });
const weekdayLongFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' });
const dayNumberFormat = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, day: 'numeric' });
const monthFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, month: 'long' });
const timeFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: 'numeric', minute: '2-digit' });

export const formatNumber = (value: number) => numberFormat.format(value);
export const formatMoney = (value: number) => `${numberFormat.format(value)} ر.س`;

function safe(format: Intl.DateTimeFormat, value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : format.format(date);
}
export const formatDate = (value: string) => safe(dateFormat, value);
export const formatDateTime = (value: string) => safe(dateTimeFormat, value);

/** Riyadh has no daylight saving, so +03:00 is always right. */
export const riyadhToIso = (day: string, time: string) =>
  new Date(`${day}T${time}:00+03:00`).toISOString();

export function isoToRiyadh(value: string): { day: string; time: string } | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return { day: dayKeyFormat.format(date), time: timeKeyFormat.format(date) };
}

export function upcomingDays(count: number) {
  const noon = new Date(`${dayKeyFormat.format(new Date())}T12:00:00+03:00`).getTime();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(noon + index * 86_400_000);
    return {
      key: dayKeyFormat.format(date),
      weekday: weekdayFormat.format(date),
      number: dayNumberFormat.format(date),
      month: monthFormat.format(date),
      label: weekdayLongFormat.format(date),
    };
  });
}

export function timeSlots(day: string) {
  const slots: { value: string; label: string }[] = [];
  for (let minutes = 7 * 60; minutes <= 23 * 60; minutes += 30) {
    const value = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    const date = new Date(`${day}T${value}:00+03:00`);
    if (date.getTime() > Date.now()) slots.push({ value, label: timeFormat.format(date) });
  }
  return slots;
}

/** Arabic number agreement: one, two, 3 to 10, and the rest. */
export function countLabel(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one;
  if (n === 2) return two;
  const rest = n % 100;
  return `${formatNumber(n)} ${rest >= 3 && rest <= 10 ? few : many}`;
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const hourText = hours ? countLabel(hours, 'ساعة', 'ساعتان', 'ساعات', 'ساعة') : '';
  const minuteText = rest ? countLabel(rest, 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة') : '';
  return [hourText, minuteText].filter(Boolean).join(' و');
}

export const reviewCountLabel = (n: number) =>
  n === 0 ? 'لا تقييمات بعد' : countLabel(n, 'تقييم واحد', 'تقييمان', 'تقييمات', 'تقييمًا');
export const bookingCountLabel = (n: number) =>
  n === 0 ? 'لا حجوزات' : countLabel(n, 'حجز واحد', 'حجزان', 'حجوزات', 'حجزًا');

/** Turns Arabic-Indic and Persian digits into Latin ones. */
export const toLatinDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/٬/g, '')
    .trim();

export function toNumber(value: string): number | null {
  const text = toLatinDigits(value).replace(/,/g, '');
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(bLat - aLat) / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}
export const formatDistance = (km: number) =>
  km < 1 ? `${formatNumber(Math.round((km * 1000) / 50) * 50)} م` : `${formatNumber(Math.round(km * 10) / 10)} كم`;

export const mapsUrl = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}`;
export const photoUrl = (path: string) => `${import.meta.env.BASE_URL}api/storage${path}`;
export const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;
