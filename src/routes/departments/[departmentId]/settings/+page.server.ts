import { error, fail } from '@sveltejs/kit';
import type {
	DepartmentAccessRole,
	DepartmentDetails,
	DepartmentRank,
	RecordSettings,
	ShiftSettings
} from '$lib/departments';
import {
	getDepartmentChannels,
	getDepartmentRoles,
	saveDepartmentSettings
} from '$lib/server/departments';
import { throttle, throttleMessage } from '$lib/server/ratelimit';
import { requireToken } from '$lib/server/session';
import { payload } from '$lib/server/settings';
import type { Actions, PageServerLoad } from './$types';

export interface DepartmentSettings {
	details: DepartmentDetails;
	ranks: DepartmentRank[];
	access_roles: DepartmentAccessRole[];
	shifts: ShiftSettings;
	records: RecordSettings;
}

function number(value: unknown): number {
	const parsed = Number(value);
	return Number.isFinite(parsed) ? Math.round(parsed) : 0;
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

function read(input: Record<string, unknown>): DepartmentSettings {
	const details =
		input.details && typeof input.details === 'object'
			? (input.details as Record<string, unknown>)
			: {};
	const shifts =
		input.shifts && typeof input.shifts === 'object'
			? (input.shifts as Record<string, unknown>)
			: {};
	const records =
		input.records && typeof input.records === 'object'
			? (input.records as Record<string, unknown>)
			: {};

	return {
		details: {
			name: string(details.name),
			short_name: string(details.short_name),
			colour: string(details.colour),
			team: string(details.team)
		},
		ranks: list(input.ranks).map((rank) => ({
			id: string(rank.id),
			name: string(rank.name),
			role_id: string(rank.role_id)
		})),
		access_roles: list(input.access_roles).map((entry) => ({
			id: string(entry.id),
			name: string(entry.name),
			role_ids: strings(entry.role_ids),
			permissions: strings(entry.permissions)
		})),
		shifts: {
			log_channel: string(shifts.log_channel),
			on_duty_role: string(shifts.on_duty_role),
			types: list(shifts.types).map((entry) => ({
				id: string(entry.id),
				name: string(entry.name),
				role_id: string(entry.role_id),
				allowed_role_ids: strings(entry.allowed_role_ids)
			})),
			week_day: number(shifts.week_day),
			week_hour: number(shifts.week_hour),
			time_zone: string(shifts.time_zone) || 'UTC',
			quota: number(shifts.quota)
		},
		records: {
			promotion_channel: string(records.promotion_channel),
			infraction_channel: string(records.infraction_channel),
			dm_members: records.dm_members === true,
			types: list(records.types).map((entry) => ({
				id: string(entry.id),
				name: string(entry.name),
				add_roles: strings(entry.add_roles),
				remove_roles: strings(entry.remove_roles),
				strip_ranks: entry.strip_ranks === true
			}))
		}
	};
}

export const load: PageServerLoad = async ({ locals, parent, url }) => {
	const token = requireToken(locals, url);
	const { department, shifts, records } = await parent();
	if (!department.permissions.includes('settings.manage')) {
		error(403, "You cannot change this department's settings.");
	}

	const linked = Boolean(department.guildId);
	const [roles, channels] = linked
		? await Promise.all([
				getDepartmentRoles(token, department.id),
				getDepartmentChannels(token, department.id)
			])
		: [[], []];

	return {
		roles,
		channels,
		settings: {
			details: {
				name: department.name,
				short_name: department.shortName,
				colour: department.colour,
				team: department.team
			},
			ranks: department.ranks,
			access_roles: department.accessRoles,
			shifts,
			records
		} satisfies DepartmentSettings
	};
};

export const actions: Actions = {
	save: async ({ locals, params, request, url }) => {
		const token = requireToken(locals, url);

		const wait = throttle(`action:${token}:${params.departmentId}`);
		if (wait) return fail(429, { message: throttleMessage(wait) });

		const input = payload(await request.formData());
		if (!input) return fail(400, { message: 'Your changes could not be read, try again.' });

		const settings = read(input);
		const message = await saveDepartmentSettings(token, params.departmentId, settings);
		if (message) return fail(400, { message });

		return { settings };
	}
};
