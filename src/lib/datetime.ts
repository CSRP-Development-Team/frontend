import { page } from '$app/state';

export type DateOrder = 'dmy' | 'mdy' | 'ymd';
export type Clock = '12' | '24';

export interface TimeFormat {
	date: DateOrder;
	clock: Clock;
	zone: string;
}

export interface DateOptions {
	month?: 'numeric' | 'short' | 'long';
	year?: boolean;
	weekday?: 'short' | 'long';
}

export interface TimeOptions {
	seconds?: boolean;
}

export const timeFormatCookie = 'timeFormat';

export const defaultTimeFormat: TimeFormat = { date: 'dmy', clock: '12', zone: '' };

export const dateOrders: { value: DateOrder; label: string }[] = [
	{ value: 'dmy', label: 'Day first' },
	{ value: 'mdy', label: 'Month first' },
	{ value: 'ymd', label: 'Year first' }
];

export const clocks: { value: Clock; label: string }[] = [
	{ value: '12', label: '12 hour' },
	{ value: '24', label: '24 hour' }
];

function validZone(zone: string): string {
	if (!zone) return '';

	try {
		new Intl.DateTimeFormat('en-US', { timeZone: zone });
		return zone;
	} catch {
		return '';
	}
}

export function parseTimeFormat(value: string | null | undefined): TimeFormat {
	const [date, clock, zone] = (value ?? '').split('|');

	return {
		date: date === 'mdy' || date === 'ymd' ? date : 'dmy',
		clock: clock === '24' ? '24' : '12',
		zone: validZone(zone ?? '')
	};
}

export function serializeTimeFormat(format: TimeFormat): string {
	return `${format.date}|${format.clock}|${validZone(format.zone)}`;
}

const cookieMaxAge = 60 * 60 * 24 * 365;

export function writeTimeFormat(format: TimeFormat) {
	const value = encodeURIComponent(serializeTimeFormat(format));
	document.cookie = `${timeFormatCookie}=${value}; path=/; max-age=${cookieMaxAge}; samesite=lax`;
}

export function browserZone(): string {
	try {
		return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
	} catch {
		return '';
	}
}

export function currentTimeFormat(): TimeFormat {
	return current();
}

function current(): TimeFormat {
	try {
		return (page.data as { timeFormat?: TimeFormat }).timeFormat ?? defaultTimeFormat;
	} catch {
		return defaultTimeFormat;
	}
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function parts(
	when: number,
	zone: string,
	options: Intl.DateTimeFormatOptions
): Record<string, string> {
	const key = `${zone}|${JSON.stringify(options)}`;
	let formatter = formatters.get(key);

	if (!formatter) {
		formatter = new Intl.DateTimeFormat('en-US', zone ? { ...options, timeZone: zone } : options);
		formatters.set(key, formatter);
	}

	const found: Record<string, string> = {};
	for (const part of formatter.formatToParts(when)) found[part.type] = part.value;
	return found;
}

function stamp(value: number | Date): number {
	return value instanceof Date ? value.getTime() : value;
}

export function formatDate(
	value: number | Date,
	options: DateOptions = {},
	format: TimeFormat = current()
): string {
	const when = stamp(value);
	if (!Number.isFinite(when)) return '';

	const month = options.month ?? 'numeric';
	const withYear = options.year !== false;
	const found = parts(when, format.zone, {
		day: month === 'numeric' ? '2-digit' : 'numeric',
		month: month === 'numeric' ? '2-digit' : month,
		year: 'numeric',
		...(options.weekday ? { weekday: options.weekday } : {})
	});

	const { day, month: name, year } = found;
	let text: string;

	if (month === 'numeric') {
		if (format.date === 'ymd') text = withYear ? `${year}-${name}-${day}` : `${name}-${day}`;
		else if (format.date === 'mdy') text = withYear ? `${name}/${day}/${year}` : `${name}/${day}`;
		else text = withYear ? `${day}/${name}/${year}` : `${day}/${name}`;
	} else if (format.date === 'mdy') {
		text = withYear ? `${name} ${day}, ${year}` : `${name} ${day}`;
	} else if (format.date === 'ymd') {
		text = withYear ? `${year} ${name} ${day}` : `${name} ${day}`;
	} else {
		text = withYear ? `${day} ${name} ${year}` : `${day} ${name}`;
	}

	return options.weekday ? `${found.weekday}, ${text}` : text;
}

export function formatTime(
	value: number | Date,
	options: TimeOptions = {},
	format: TimeFormat = current()
): string {
	const when = stamp(value);
	if (!Number.isFinite(when)) return '';

	const twelve = format.clock === '12';
	const found = parts(when, format.zone, {
		hour: twelve ? 'numeric' : '2-digit',
		minute: '2-digit',
		...(options.seconds ? { second: '2-digit' } : {}),
		hourCycle: twelve ? 'h12' : 'h23'
	});

	const clock = `${found.hour}:${found.minute}${options.seconds ? `:${found.second}` : ''}`;
	return twelve ? `${clock} ${(found.dayPeriod ?? '').toUpperCase()}` : clock;
}

export function formatDateTime(
	value: number | Date,
	options: DateOptions & TimeOptions = {},
	format: TimeFormat = current()
): string {
	const date = formatDate(value, options, format);
	return date ? `${date} ${formatTime(value, options, format)}` : '';
}

export function formatWeekday(value: number | Date, format: TimeFormat = current()): string {
	const when = stamp(value);
	if (!Number.isFinite(when)) return '';

	return parts(when, format.zone, { weekday: 'long' }).weekday ?? '';
}
