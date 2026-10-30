import { TtlCache } from './cache';
import { call, getDiscordProfiles, type Reply } from './panel';

export interface ActivityPoint {
	id: string;
	userId: string;
	username: string;
	waveId: string;
	waveNumber: number;
	awardedAt: number;
	seconds: number;
	quota: number;
	reason: string;
	voided: boolean;
	voidedByUsername: string;
	voidedAt: number;
	addedByUsername: string;
}

export interface InactivityMember {
	userId: string;
	username: string;
	points: number;
	tier: string;
	history: ActivityPoint[];
	avatarUrl: string;
	eligible: boolean;
	terminated: boolean;
	terminatedAt: number;
	terminatedByUsername: string;
	terminatedManually: boolean;
	canTerminate: boolean;
	protectedReason: string;
	canReinstate: boolean;
	reinstateReason: string;
}

const ttl = 30_000;
const ledger = new TtlCache<InactivityMember[]>(ttl);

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

function readPoint(raw: Record<string, unknown>): ActivityPoint {
	return {
		id: string(raw.id),
		userId: string(raw.user_id),
		username: string(raw.username),
		waveId: string(raw.wave_id),
		waveNumber: number(raw.wave_number),
		awardedAt: number(raw.awarded_at),
		seconds: number(raw.seconds),
		quota: number(raw.quota),
		reason: string(raw.reason),
		voided: raw.voided === true,
		voidedByUsername: string(raw.voided_by_username),
		voidedAt: number(raw.voided_at),
		addedByUsername: string(raw.added_by_username)
	};
}

function readMember(raw: Record<string, unknown>): InactivityMember {
	return {
		userId: string(raw.user_id),
		username: string(raw.handle) || string(raw.username) || 'Unknown member',
		points: number(raw.points),
		tier: string(raw.tier),
		history: list(raw.history).map(readPoint),
		avatarUrl: string(raw.avatar_url),
		eligible: raw.eligible === true,
		terminated: raw.terminated === true,
		terminatedAt: number(raw.terminated_at),
		terminatedByUsername: string(raw.terminated_by_username),
		terminatedManually: raw.terminated_manually === true,
		canTerminate: raw.can_terminate === true,
		protectedReason: string(raw.protected_reason),
		canReinstate: raw.can_reinstate === true,
		reinstateReason: string(raw.reinstate_reason)
	};
}

const versions = new Map<string, number>();

function ledgerKey(guildId: string, token: string): string {
	return `${guildId}:${versions.get(guildId) ?? 0}:${token}`;
}

export function clearInactivity(guildId: string) {
	versions.set(guildId, (versions.get(guildId) ?? 0) + 1);
}

export async function getInactivity(
	token: string,
	guildId: string
): Promise<InactivityMember[] | null> {
	const members =
		ledger.get(ledgerKey(guildId, token)) ??
		(await ledger.dedupe(`inactivity:${ledgerKey(guildId, token)}`, async () => {
			const reply = await call(token, `/${guildId}/GetInactivityPoints`, {}, 20_000);
			if (reply?.status !== 200) return ledger.stale(ledgerKey(guildId, token)) ?? null;

			const value = list(reply.body.members)
				.map(readMember)
				.filter((member) => member.userId);

			ledger.set(ledgerKey(guildId, token), value);
			return value;
		}));

	if (!members) return null;

	const unresolved = members.filter((member) => !member.avatarUrl).map((member) => member.userId);
	const profiles = unresolved.length ? await getDiscordProfiles(token, unresolved) : new Map();

	return members.map((member) => {
		const profile = profiles.get(member.userId);
		if (!profile) return member;

		return {
			...member,
			avatarUrl: profile.avatarUrl,
			username: profile.handle || member.username
		};
	});
}

export async function terminateMember(
	token: string,
	guildId: string,
	userId: string
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/TerminateInactivityMember/${userId}`, {
		method: 'POST'
	});
	if (reply?.status !== 200)
		return reason(reply, 'Could not terminate that member, try again shortly.');

	clearInactivity(guildId);
	return null;
}

export async function reinstateMember(
	token: string,
	guildId: string,
	userId: string
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/ReinstateInactivityMember/${userId}`, {
		method: 'POST'
	});
	if (reply?.status !== 200)
		return reason(reply, 'Could not reinstate that member, try again shortly.');

	clearInactivity(guildId);
	return null;
}

export async function addPoints(
	token: string,
	guildId: string,
	userId: string,
	count: number,
	note: string
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/AddInactivityPoints/${userId}`, {
		method: 'POST',
		body: JSON.stringify({ count, reason: note })
	});
	if (reply?.status !== 200) return reason(reply, 'Could not add those points, try again shortly.');

	clearInactivity(guildId);
	return null;
}

export async function voidPoint(
	token: string,
	guildId: string,
	pointId: string
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/VoidInactivityPoint/${pointId}`, {
		method: 'POST'
	});
	if (reply?.status !== 200) return reason(reply, 'Could not void that point, try again shortly.');

	clearInactivity(guildId);
	return null;
}
