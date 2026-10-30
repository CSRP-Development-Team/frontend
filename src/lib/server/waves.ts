import { TtlCache } from './cache';
import { call, getDiscordProfiles, type Reply } from './panel';

export interface WaveSummary {
	id: string;
	number: number;
	status: string;
	startAt: number;
	endAt: number;
	length: number;
	closedAt: number;
	createdBy: string;
	createdByUsername: string;
	closedByUsername: string;
	totalSeconds: number;
	totalShifts: number;
	staffCount: number;
}

export interface WaveRanking {
	rank: number;
	userId: string;
	username: string;
	nickname: string;
	seconds: number;
	shifts: number;
	average: number;
	moderations: number;
	quota: number;
	metQuota: boolean;
	avatarUrl: string;
}

export interface WaveDetail extends WaveSummary {
	rankings: WaveRanking[];
	byType: Record<string, WaveRanking[]>;
}

export interface WaveList {
	current: WaveSummary | null;
	waves: WaveSummary[];
}

const ttl = 30_000;
const waves = new TtlCache<WaveList>(ttl);

function reason(reply: Reply | null, fallback: string): string {
	const message = reply?.body.message;
	return typeof message === 'string' && message ? message : fallback;
}

function list(value: unknown): Record<string, unknown>[] {
	return Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
}

function number(value: unknown): number {
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : 0;
}

function string(value: unknown): string {
	return typeof value === 'string' ? value : '';
}

function readSummary(raw: Record<string, unknown>): WaveSummary {
	return {
		id: string(raw.id),
		number: number(raw.number),
		status: string(raw.status) || 'closed',
		startAt: number(raw.start_at),
		endAt: number(raw.end_at),
		length: number(raw.length),
		closedAt: number(raw.closed_at),
		createdBy: string(raw.created_by),
		createdByUsername: string(raw.created_by_username),
		closedByUsername: string(raw.closed_by_username),
		totalSeconds: number(raw.total_seconds),
		totalShifts: number(raw.total_shifts),
		staffCount: number(raw.staff_count)
	};
}

function readRanking(raw: Record<string, unknown>): WaveRanking {
	return {
		rank: number(raw.rank),
		userId: string(raw.user_id),
		username: string(raw.username) || 'Unknown member',
		nickname: string(raw.nickname),
		seconds: number(raw.seconds),
		shifts: number(raw.shifts),
		average: number(raw.average),
		moderations: number(raw.moderations),
		quota: number(raw.quota),
		metQuota: raw.met_quota === true,
		avatarUrl: string(raw.avatar_url)
	};
}

export function clearWaves(guildId: string) {
	waves.delete(guildId);
}

export async function getWaves(token: string, guildId: string): Promise<WaveList | null> {
	const cached = waves.get(guildId);
	if (cached) return cached;

	return waves.dedupe(`waves:${guildId}`, async () => {
		const reply = await call(token, `/${guildId}/GetShiftWaves`);
		if (reply?.status !== 200) return waves.stale(guildId) ?? null;

		const value: WaveList = {
			current: reply.body.current
				? readSummary(reply.body.current as Record<string, unknown>)
				: null,
			waves: list(reply.body.waves)
				.map(readSummary)
				.filter((wave) => wave.id)
		};

		waves.set(guildId, value);
		return value;
	});
}

export async function getWave(
	token: string,
	guildId: string,
	waveId: string
): Promise<WaveDetail | null> {
	const reply = await call(token, `/${guildId}/GetShiftWave/${waveId}`, {}, 30_000);
	if (reply?.status !== 200) return null;

	const rankings = list(reply.body.rankings).map(readRanking);
	const rawTypes = (reply.body.by_type ?? {}) as Record<string, unknown>;
	const byType = Object.fromEntries(
		Object.entries(rawTypes).map(([name, value]) => [name, list(value).map(readRanking)])
	);

	const everyone = [rankings, ...Object.values(byType)].flat();
	const unresolved = [
		...new Set(everyone.filter((entry) => !entry.avatarUrl).map((entry) => entry.userId))
	];
	const profiles = unresolved.length ? await getDiscordProfiles(token, unresolved) : new Map();

	for (const entry of everyone) {
		const profile = profiles.get(entry.userId);
		if (!profile) continue;

		entry.avatarUrl = profile.avatarUrl;
		if (entry.username === 'Unknown member' && profile.username) entry.username = profile.username;
	}

	return {
		...readSummary(reply.body),
		rankings,
		byType
	};
}

export async function scheduleWave(
	token: string,
	guildId: string,
	endAt: number,
	length: number
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/ScheduleShiftWave`, {
		method: 'POST',
		body: JSON.stringify({ end_at: endAt, length })
	});

	if (reply?.status !== 200)
		return reason(reply, 'Could not schedule that wave, try again shortly.');

	waves.delete(guildId);
	return null;
}

export async function closeWave(token: string, guildId: string): Promise<string | null> {
	const reply = await call(token, `/${guildId}/CloseShiftWave`, { method: 'POST' }, 60_000);
	if (reply?.status !== 200) return reason(reply, 'Could not close that wave, try again shortly.');

	waves.delete(guildId);
	return null;
}

export async function deleteWave(
	token: string,
	guildId: string,
	waveId: string
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/DeleteShiftWave/${waveId}`, { method: 'DELETE' });
	if (reply?.status !== 200) return reason(reply, 'Could not delete that wave, try again shortly.');

	waves.delete(guildId);
	return null;
}
