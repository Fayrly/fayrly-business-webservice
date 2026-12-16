const LOCALE = 'id-ID';
const TIME_ZONE = 'Asia/Jakarta';

type Parts = Record<string, string>;

const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const numberFormatters = new Map<string, Intl.NumberFormat>();
let relativeFormatter: Intl.RelativeTimeFormat | null = null;

function dateFormatter(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify(options);
  let formatter = dateFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: TIME_ZONE });
    dateFormatters.set(key, formatter);
  }
  return formatter;
}

function numberFormatter(options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const key = JSON.stringify(options);
  let formatter = numberFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALE, options);
    numberFormatters.set(key, formatter);
  }
  return formatter;
}

function partValues(date: Date, options: Intl.DateTimeFormatOptions): Parts {
  return dateFormatter(options)
    .formatToParts(date)
    .reduce<Parts>((acc, part) => {
      if (part.type !== 'literal') {
        acc[part.type] = part.value;
      }
      return acc;
    }, {});
}

export function formatEventDate(startsAt: string, endsAt?: string | null): string {
  const start = new Date(startsAt);
  const p = partValues(start, {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return `${p['day']} ${p['month']} '${p['year']} • ${p['hour']}.${p['minute']} WIB`;
}

export function formatLongDate(startsAt: string): string {
  return dateFormatter({
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(startsAt));
}

export function formatShortDate(value: string): string {
  return dateFormatter({
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatDateTime(value: string): string {
  return dateFormatter({
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

export function formatTimeRange(startsAt: string, endsAt?: string | null): string {
  const start = partValues(new Date(startsAt), {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  if (!endsAt) {
    return `${start['hour']}.${start['minute']} WIB`;
  }
  const end = partValues(new Date(endsAt), {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const sameDay = wibDayNumber(new Date(startsAt)) === wibDayNumber(new Date(endsAt));
  return sameDay
    ? `${start['hour']}.${start['minute']} – ${end['hour']}.${end['minute']} WIB`
    : `${start['hour']}.${start['minute']} WIB`;
}

export function extraDays(startsAt: string, endsAt?: string | null): number {
  if (!endsAt) {
    return 0;
  }
  return Math.max(0, wibDayNumber(new Date(endsAt)) - wibDayNumber(new Date(startsAt)));
}

function wibDayNumber(date: Date): number {
  const p = partValues(date, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return Date.UTC(Number(p['year']), Number(p['month']) - 1, Number(p['day'])) / 86_400_000;
}

export function wibStartOfDayIso(date: Date): string {
  const p = partValues(date, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return new Date(
    Date.UTC(Number(p['year']), Number(p['month']) - 1, Number(p['day']), -7),
  ).toISOString();
}

export function formatCompactPrice(value: number, currency = 'IDR'): string {
  if (value <= 0) {
    return 'Gratis';
  }
  const unit = currency === 'IDR' ? 'IDR' : currency;
  if (value >= 1_000_000) {
    return `${unit} ${decimal(value / 1_000_000)}JT`;
  }
  if (value >= 1_000) {
    return `${unit} ${decimal(value / 1_000)}K`;
  }
  return `${unit} ${value}`;
}

export function formatMoney(value: number, currency = 'IDR'): string {
  if (value <= 0) {
    return 'Gratis';
  }
  return numberFormatter({
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPriceRange(min: number, max: number, currency = 'IDR'): string {
  if (max <= 0 && min <= 0) {
    return 'Gratis';
  }
  if (min === max || max <= 0) {
    return formatMoney(min, currency);
  }
  if (min <= 0) {
    return `Gratis – ${formatMoney(max, currency)}`;
  }
  return `${formatMoney(min, currency)} – ${formatMoney(max, currency)}`;
}

export function formatNumber(value: number): string {
  return numberFormatter().format(value);
}

export function formatRelativeTime(value: string): string {
  const date = new Date(value);
  const diffMs = date.getTime() - Date.now();
  const divisions: { amount: number; unit: Intl.RelativeTimeFormatUnit }[] = [
    { amount: 60, unit: 'second' },
    { amount: 60, unit: 'minute' },
    { amount: 24, unit: 'hour' },
    { amount: 7, unit: 'day' },
    { amount: 4.34524, unit: 'week' },
    { amount: 12, unit: 'month' },
    { amount: Number.POSITIVE_INFINITY, unit: 'year' },
  ];
  relativeFormatter ??= new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
  let duration = diffMs / 1000;
  for (const division of divisions) {
    if (Math.abs(duration) < division.amount) {
      return relativeFormatter.format(Math.round(duration), division.unit);
    }
    duration /= division.amount;
  }
  return relativeFormatter.format(Math.round(duration), 'year');
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

/** Converts an ISO timestamp to the value an input[type=datetime-local] expects, in WIB. */
export function isoToWibInput(value?: string | null): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const p = partValues(date, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return `${p['year']}-${p['month']}-${p['day']}T${p['hour']}:${p['minute']}`;
}

/** Interprets a datetime-local value as WIB (+07:00) and returns an ISO timestamp. */
export function wibInputToIso(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const date = new Date(`${trimmed.length === 16 ? trimmed : trimmed}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function isoToDateInput(value?: string | null): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const p = partValues(date, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${p['year']}-${p['month']}-${p['day']}`;
}

export function dateInputToIso(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const date = new Date(`${trimmed}T00:00:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function formatBytes(value: number): string {
  return numberFormatter({ maximumFractionDigits: 0 }).format(value);
}

function decimal(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
}
