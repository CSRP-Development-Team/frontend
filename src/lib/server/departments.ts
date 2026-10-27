import { env } from '$env/dynamic/private';
import type {
	Department,
	DepartmentAccessRole,
	DepartmentDeployment,
	DepartmentDetails,
	DepartmentMember,
	DepartmentRecord,
	DepartmentRank,
	DepartmentShift,
	DeploymentCounts,
	DeploymentSettings,
	LoaSettings,
	DutyState,
	LinkableServer,
	OnDuty,
	RecordSettings,
	ShiftSettings,
	WeekRow
} from '../departments';
import type { Role } from './discord';
import type { LiveStatus } from './overview';
import { readOnDuty, type DepartmentOnDuty } from './panel';
import { call, type Reply } from './panel';

const departmentsFallback = 'https://departments.officialcaliforniastateroleplay.com';
const siteFallback = 'https://staff-moderation.officialcaliforniastateroleplay.com';

export const departmentsCookie = 'authDepartments';

export function departmentsUrl(): string {
	return (env.DEPARTMENTS_URL || departmentsFallback).replace(/\/+$/, '');
}

export function siteUrl(): string {
	return (env.SITE_URL || siteFallback).replace(/\/+$/, '');
}

export interface DepartmentList {
	departments: Department[];
	permissions: Record<string, string>;
	teams: string[];
}

export interface DepartmentOverview {
	department: Department;
	catalog: Record<string, string>;
	teams: string[];
	shifts: ShiftSettings;
	records: RecordSettings;
	deployments: DeploymentSettings;
	loas: LoaSettings;
}

export interface DepartmentChannel {
	id: string;
	name: string;
}

function reason(reply: Reply | null, fallback: string): string {
	const message = reply?.body.message;
	return typeof message === 'string' && message ? message : fallback;
}

function list(value: unknown): Record<string, unknown>[] {
	return Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
}

function string(value: unknown): string {
	return typeof value === 'string' ? value : '';
}

function strings(value: unknown): string[] {
	return Array.isArray(value) ? value.filter((entry) => typeof entry === 'string') : [];
}

function optional(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : null;
}

function catalog(value: unknown): Record<string, string> {
	const raw = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
	return Object.fromEntries(Object.entries(raw).map(([key, label]) => [key, string(label)]));
}

function readDepartment(raw: Record<string, unknown>): Department {
	const server =
		raw.server && typeof raw.server === 'object' ? (raw.server as Record<string, unknown>) : null;

	return {
		id: string(raw.id),
		mainGuildId: string(raw.main_guild_id),
		guildId: string(raw.guild_id),
		name: string(raw.name),
		shortName: string(raw.short_name),
		colour: string(raw.colour) || '#3b82f6',
		team: string(raw.team),
		ranks: list(raw.ranks).map((rank): DepartmentRank => ({
			id: string(rank.id),
			name: string(rank.name),
			role_id: string(rank.role_id),
			quota: optional(rank.quota),
			host_quota: optional(rank.host_quota),
			attend_quota: optional(rank.attend_quota)
		})),
		accessRoles: list(raw.access_roles).map((entry): DepartmentAccessRole => ({
			id: string(entry.id),
			name: string(entry.name),
			role_ids: strings(entry.role_ids),
			permissions: strings(entry.permissions)
		})),
		createdAt: Number(raw.created_at) || 0,
		server: server
			? {
					id: string(server.id),
					name: string(server.name),
					iconUrl: string(server.icon_url),
					members: Number(server.members) || 0
				}
			: null,
		permissions: strings(raw.permissions)
	};
}

export async function getDepartments(
	token: string,
	guildId: string
): Promise<DepartmentList | null> {
	const reply = await call(token, `/${guildId}/Departments`);
	if (reply?.status !== 200) return null;

	return {
		departments: list(reply.body.departments).map(readDepartment),
		permissions: catalog(reply.body.permissions),
		teams: strings(reply.body.teams)
	};
}

export async function getLinkable(token: string, guildId: string): Promise<LinkableServer[]> {
	const reply = await call(token, `/${guildId}/Departments/Linkable`, {}, 20_000);
	if (reply?.status !== 200) return [];

	return list(reply.body.servers).map((server) => ({
		id: string(server.id),
		name: string(server.name),
		iconUrl: string(server.icon_url)
	}));
}

export async function createDepartment(
	token: string,
	guildId: string,
	details: DepartmentDetails
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/Departments`, {
		method: 'POST',
		body: JSON.stringify(details)
	});
	return reply?.status === 200 ? null : reason(reply, 'Could not create that department.');
}

export async function updateDepartment(
	token: string,
	guildId: string,
	departmentId: string,
	details: DepartmentDetails
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/Departments/${departmentId}`, {
		method: 'PATCH',
		body: JSON.stringify(details)
	});
	return reply?.status === 200 ? null : reason(reply, 'Could not save that department.');
}

export async function deleteDepartment(
	token: string,
	guildId: string,
	departmentId: string
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/Departments/${departmentId}`, { method: 'DELETE' });
	return reply?.status === 200 ? null : reason(reply, 'Could not delete that department.');
}

export async function linkDepartment(
	token: string,
	guildId: string,
	departmentId: string,
	serverId: string
): Promise<string | null> {
	const reply = await call(
		token,
		`/${guildId}/Departments/${departmentId}/Link`,
		{ method: 'POST', body: JSON.stringify({ server_id: serverId }) },
		20_000
	);
	return reply?.status === 200 ? null : reason(reply, 'Could not link that server.');
}

export async function unlinkDepartment(
	token: string,
	guildId: string,
	departmentId: string
): Promise<string | null> {
	const reply = await call(token, `/${guildId}/Departments/${departmentId}/Unlink`, {
		method: 'POST'
	});
	return reply?.status === 200 ? null : reason(reply, 'Could not unlink that server.');
}

export async function getMyDepartments(token: string): Promise<Department[] | null> {
	const reply = await call(token, '/Departments/Mine', {}, 20_000);
	if (reply?.status !== 200) return null;

	return list(reply.body.departments).map(readDepartment);
}

export async function getOverview(
	token: string,
	departmentId: string
): Promise<{ status: number; overview: DepartmentOverview | null; message: string }> {
	const reply = await call(token, `/Departments/${departmentId}/Overview`);
	if (reply?.status !== 200) {
		return {
			status: reply?.status ?? 502,
			overview: null,
			message: reason(reply, 'This department is unavailable right now, try again shortly.')
		};
	}

	const department = readDepartment(reply.body.department as Record<string, unknown>);
	department.permissions = strings(reply.body.permissions);

	return {
		status: 200,
		overview: {
			department,
			catalog: catalog(reply.body.catalog),
			teams: strings(reply.body.teams),
			shifts: reply.body.shifts as ShiftSettings,
			records: reply.body.records as RecordSettings,
			deployments: reply.body.deployments as DeploymentSettings,
			loas: reply.body.loas as LoaSettings
		},
		message: ''
	};
}

export async function getDepartmentRoles(token: string, departmentId: string): Promise<Role[]> {
	const reply = await call(token, `/Departments/${departmentId}/Roles`);
	if (reply?.status !== 200) return [];

	return list(reply.body.roles).map((role) => ({
		id: string(role.id),
		name: string(role.name),
		color: Number(role.colour) || 0,
		position: Number(role.position) || 0,
		iconUrl: ''
	}));
}

export async function saveDepartmentSettings(
	token: string,
	departmentId: string,
	settings: {
		ranks: DepartmentRank[];
		access_roles: DepartmentAccessRole[];
		details: DepartmentDetails;
		shifts: ShiftSettings;
		records: RecordSettings;
		deployments: DeploymentSettings;
		loas: LoaSettings;
	}
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Settings`, {
		method: 'PATCH',
		body: JSON.stringify(settings)
	});
	return reply?.status === 200 ? null : reason(reply, 'Could not save those settings.');
}

export async function getDepartmentChannels(
	token: string,
	departmentId: string
): Promise<DepartmentChannel[]> {
	const reply = await call(token, `/Departments/${departmentId}/Channels`);
	if (reply?.status !== 200) return [];

	return list(reply.body.channels).map((channel) => ({
		id: string(channel.id),
		name: string(channel.name)
	}));
}

export async function getShifts(
	token: string,
	departmentId: string
): Promise<{ me: DutyState; active: OnDuty[] } | null> {
	const reply = await call(token, `/Departments/${departmentId}/Shifts`, {}, 20_000);
	if (reply?.status !== 200) return null;

	return { me: reply.body.me as DutyState, active: list(reply.body.active) as unknown as OnDuty[] };
}

export async function shiftAction(
	token: string,
	departmentId: string,
	action: 'start' | 'break' | 'end',
	typeId = ''
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Shifts/${action}`, {
		method: 'POST',
		body: JSON.stringify({ type_id: typeId })
	});
	return reply?.status === 200 ? null : reason(reply, 'That did not work, try again shortly.');
}

export async function getWeek(
	token: string,
	departmentId: string,
	offset: number
): Promise<{
	weekStart: number;
	weekEnd: number;
	quota: number;
	hostQuota: number;
	attendQuota: number;
	byRank: boolean;
	rows: WeekRow[];
} | null> {
	const reply = await call(token, `/Departments/${departmentId}/Week?offset=${offset}`, {}, 20_000);
	if (reply?.status !== 200) return null;

	return {
		weekStart: Number(reply.body.week_start) || 0,
		weekEnd: Number(reply.body.week_end) || 0,
		quota: Number(reply.body.quota) || 0,
		hostQuota: Number(reply.body.host_quota) || 0,
		attendQuota: Number(reply.body.attend_quota) || 0,
		byRank: reply.body.by_rank === true,
		rows: list(reply.body.rows) as unknown as WeekRow[]
	};
}

export async function getHistory(
	token: string,
	departmentId: string,
	userId: string,
	offset: number
): Promise<DepartmentShift[] | null> {
	const reply = await call(
		token,
		`/Departments/${departmentId}/History/${userId}?offset=${offset}`
	);
	if (reply?.status !== 200) return null;

	return list(reply.body.shifts) as unknown as DepartmentShift[];
}

export async function manageShift(
	token: string,
	departmentId: string,
	body: { action: string; user_id?: string; type_id?: string; seconds?: number; shift_id?: string }
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Manage`, {
		method: 'POST',
		body: JSON.stringify(body)
	});
	return reply?.status === 200 ? null : reason(reply, 'That did not work, try again shortly.');
}

export async function getMembers(
	token: string,
	departmentId: string
): Promise<DepartmentMember[] | null> {
	const reply = await call(token, `/Departments/${departmentId}/Members`, {}, 20_000);
	if (reply?.status !== 200) return null;

	return list(reply.body.members) as unknown as DepartmentMember[];
}

export async function assignCallsign(
	token: string,
	departmentId: string,
	userId: string,
	callsign: string
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Members/${userId}/Callsign`, {
		method: 'PUT',
		body: JSON.stringify({ callsign })
	});
	return reply?.status === 200 ? null : reason(reply, 'Could not save that callsign.');
}

export async function denyCallsign(
	token: string,
	departmentId: string,
	userId: string
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Members/${userId}/Deny`, {
		method: 'POST'
	});
	return reply?.status === 200 ? null : reason(reply, 'Could not deny that request.');
}

export async function requestCallsign(
	token: string,
	departmentId: string,
	callsign: string
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Callsign`, {
		method: 'POST',
		body: JSON.stringify({ callsign })
	});
	return reply?.status === 200 ? null : reason(reply, 'Could not send that request.');
}

export interface MemberRecord {
	member: DepartmentMember;
	records: DepartmentRecord[];
	ranks: { id: string; name: string }[];
	types: { id: string; name: string }[];
}

export async function getMemberRecord(
	token: string,
	departmentId: string,
	userId: string
): Promise<{ status: number; record: MemberRecord | null; message: string }> {
	const reply = await call(token, `/Departments/${departmentId}/Member/${userId}`, {}, 20_000);
	if (reply?.status !== 200) {
		return {
			status: reply?.status ?? 502,
			record: null,
			message: reason(reply, 'That member is unavailable right now, try again shortly.')
		};
	}

	return {
		status: 200,
		record: {
			member: reply.body.member as DepartmentMember,
			records: list(reply.body.records) as unknown as DepartmentRecord[],
			ranks: list(reply.body.ranks).map((rank) => ({
				id: string(rank.id),
				name: string(rank.name)
			})),
			types: list(reply.body.types).map((entry) => ({
				id: string(entry.id),
				name: string(entry.name)
			}))
		},
		message: ''
	};
}

export async function memberAction(
	token: string,
	departmentId: string,
	userId: string,
	action: 'Rank' | 'Infract',
	body: { rank_id?: string; type_id?: string; reason: string }
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Member/${userId}/${action}`, {
		method: 'POST',
		body: JSON.stringify(body)
	});
	return reply?.status === 200 ? null : reason(reply, 'That did not work, try again shortly.');
}

export async function recordAction(
	token: string,
	departmentId: string,
	recordId: string,
	action: 'revoke' | 'appeal' | 'decide',
	body: { reason: string; accept?: boolean }
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Records/${recordId}/${action}`, {
		method: 'POST',
		body: JSON.stringify(body)
	});
	return reply?.status === 200 ? null : reason(reply, 'That did not work, try again shortly.');
}

export async function getRecords(
	token: string,
	departmentId: string,
	before = 0
): Promise<{ records: DepartmentRecord[]; appeals: DepartmentRecord[] } | null> {
	const reply = await call(
		token,
		`/Departments/${departmentId}/Records${before ? `?before=${before}` : ''}`,
		{},
		20_000
	);
	if (reply?.status !== 200) return null;

	return {
		records: list(reply.body.records) as unknown as DepartmentRecord[],
		appeals: list(reply.body.appeals) as unknown as DepartmentRecord[]
	};
}

export interface DeploymentOverview {
	active: DepartmentDeployment | null;
	history: DepartmentDeployment[];
	me: DeploymentCounts;
	requestReady: number;
}

export async function getDeployments(
	token: string,
	departmentId: string,
	before = 0
): Promise<DeploymentOverview | null> {
	const reply = await call(
		token,
		`/Departments/${departmentId}/Deployments${before ? `?before=${before}` : ''}`,
		{},
		20_000
	);
	if (reply?.status !== 200) return null;

	return {
		active: (reply.body.active as DepartmentDeployment | null) ?? null,
		history: list(reply.body.history) as unknown as DepartmentDeployment[],
		me: reply.body.me as DeploymentCounts,
		requestReady: Number(reply.body.request_ready) || 0
	};
}

export async function deploymentAction(
	token: string,
	departmentId: string,
	action: 'start' | 'end' | 'attend' | 'request' | 'exclude' | 'include' | 'remove',
	body: { deployment_id?: string; user_id?: string } = {}
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Deployments/${action}`, {
		method: 'POST',
		body: JSON.stringify(body)
	});
	return reply?.status === 200 ? null : reason(reply, 'That did not work, try again shortly.');
}

export interface LiveRow {
	id: string;
	name: string;
	team: string;
	permission: string;
	callsign: string;
	wantedStars: number;
	placed: boolean;
	x: number;
	z: number;
	postal: string;
	street: string;
	member: DepartmentOnDuty | null;
}

export interface DepartmentLive {
	team: string;
	players: LiveRow[];
	onDuty: DepartmentOnDuty[];
	total: number;
	status: LiveStatus;
	message: string;
}

export async function getLive(token: string, departmentId: string): Promise<DepartmentLive | null> {
	const reply = await call(token, `/Departments/${departmentId}/Live`, {}, 20_000);
	if (reply?.status !== 200) return null;

	const code = Number(reply.body.status) || 200;
	return {
		team: string(reply.body.team),
		players: list(reply.body.players).map((raw) => ({
			id: string(raw.id),
			name: string(raw.name) || 'Unknown',
			team: string(raw.team) || 'Civilian',
			permission: string(raw.permission) || 'Normal',
			callsign: string(raw.callsign),
			wantedStars: Number(raw.wanted_stars) || 0,
			placed: raw.placed === true,
			x: Number(raw.x) || 0,
			z: Number(raw.z) || 0,
			postal: string(raw.postal),
			street: string(raw.street),
			member:
				raw.member && typeof raw.member === 'object'
					? readOnDuty(raw.member as Record<string, unknown>)
					: null
		})),
		onDuty: list(reply.body.on_duty).map(readOnDuty),
		total: Number(reply.body.total) || 0,
		status:
			code === 200
				? 'ok'
				: code === 422
					? 'offline'
					: code === 400
						? 'unconfigured'
						: 'unavailable',
		message: string(reply.body.message)
	};
}
