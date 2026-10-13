import { env } from '$env/dynamic/private';
import type {
	Department,
	DepartmentAccessRole,
	DepartmentDetails,
	DepartmentRank,
	LinkableServer
} from '../departments';
import type { Role } from './discord';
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
			role_id: string(rank.role_id)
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
			teams: strings(reply.body.teams)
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
	}
): Promise<string | null> {
	const reply = await call(token, `/Departments/${departmentId}/Settings`, {
		method: 'PATCH',
		body: JSON.stringify(settings)
	});
	return reply?.status === 200 ? null : reason(reply, 'Could not save those settings.');
}
