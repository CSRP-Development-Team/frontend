import { error, fail } from '@sveltejs/kit';
import { authorizeAction, authorizeGuild } from '$lib/server/dashboard';
import {
	bool,
	getSettings,
	group,
	id,
	ids,
	num,
	payload,
	saveSettings
} from '$lib/server/settings';
import { closeWave, deleteWave, getWaves, scheduleWave } from '$lib/server/waves';
import type { Actions, PageServerLoad } from './$types';

const section = 'shift-waves';

export interface WaveSettings {
	enabled: boolean;
	channel: string;
	length: number;
	announce: boolean;
	direct_message: boolean;
}

export interface InactivitySettings {
	enabled: boolean;
	cooldown: number;
	warning_points: number;
	strike_points: number;
	termination_points: number;
	warning_role: string;
	strike_role: string;
	termination_role: string;
	strip_roles: boolean;
	auto_terminate: boolean;
	staff_roles: string[];
	skip_leave: boolean;
	channel: string;
	direct_message: boolean;
}

function read(raw: Record<string, unknown>): WaveSettings {
	const stored = group(raw, 'shift_waves');

	return {
		enabled: bool(stored.enabled),
		channel: id(stored.channel),
		length: Math.max(3600, num(stored.length, 1_209_600)),
		announce: stored.announce !== false,
		direct_message: bool(stored.direct_message)
	};
}

function write(input: Record<string, unknown>): WaveSettings {
	return {
		enabled: bool(input.enabled),
		channel: id(input.channel),
		length: Math.max(3600, num(input.length, 1_209_600)),
		announce: bool(input.announce),
		direct_message: bool(input.direct_message)
	};
}

function readInactivity(raw: Record<string, unknown>): InactivitySettings {
	const stored = group(raw, 'inactivity_notices');

	return {
		enabled: bool(stored.enabled),
		cooldown: Math.max(0, num(stored.cooldown, 604_800)),
		warning_points: Math.max(1, num(stored.warning_points, 1)),
		strike_points: Math.max(1, num(stored.strike_points, 2)),
		termination_points: Math.max(1, num(stored.termination_points, 6)),
		warning_role: id(stored.warning_role),
		strike_role: id(stored.strike_role),
		termination_role: id(stored.termination_role),
		strip_roles: bool(stored.strip_roles),
		auto_terminate: stored.auto_terminate !== false,
		staff_roles: ids(stored.staff_roles),
		skip_leave: stored.skip_leave !== false,
		channel: id(stored.channel),
		direct_message: bool(stored.direct_message)
	};
}

function writeInactivity(input: Record<string, unknown>): InactivitySettings {
	const warning = Math.max(1, num(input.warning_points, 1));
	const strike = Math.max(warning + 1, num(input.strike_points, 2));
	const termination = Math.max(strike + 1, num(input.termination_points, 6));

	return {
		enabled: bool(input.enabled),
		cooldown: Math.max(0, num(input.cooldown, 604_800)),
		warning_points: warning,
		strike_points: strike,
		termination_points: termination,
		warning_role: id(input.warning_role),
		strike_role: id(input.strike_role),
		termination_role: id(input.termination_role),
		strip_roles: bool(input.strip_roles),
		auto_terminate: bool(input.auto_terminate),
		staff_roles: ids(input.staff_roles),
		skip_leave: bool(input.skip_leave),
		channel: id(input.channel),
		direct_message: bool(input.direct_message)
	};
}

export const load: PageServerLoad = async (event) => {
	const { token, guild } = await authorizeGuild(event);

	const raw = await getSettings(token, guild.id);
	if (!raw) error(502, 'Your server settings are unavailable right now, try again shortly.');

	const waves = await getWaves(token, guild.id);
	if (!waves) error(502, 'Your shift waves are unavailable right now, try again shortly.');

	return {
		settings: read(raw),
		inactivity: readInactivity(raw),
		current: waves.current,
		waves: waves.waves
	};
};

export const actions: Actions = {
	save: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const input = payload(await event.request.formData());
		if (!input) return fail(400, { message: 'Your changes could not be read, try again.' });

		const message = await saveSettings(
			token,
			guild.id,
			{
				shift_waves: write(input),
				inactivity_notices: writeInactivity((input.inactivity as Record<string, unknown>) ?? {})
			},
			section
		);
		if (message) return fail(502, { message });

		return { saved: true };
	},

	schedule: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const endAt = Number(form.get('endAt') ?? 0);
		const length = Number(form.get('length') ?? 0);

		if (!Number.isFinite(endAt) || endAt <= Math.floor(Date.now() / 1000)) {
			return fail(400, { message: 'Pick an end date and time in the future.' });
		}

		const message = await scheduleWave(
			token,
			guild.id,
			Math.round(endAt),
			Number.isFinite(length) ? Math.round(length) : 0
		);
		if (message) return fail(502, { message });

		return { scheduled: true };
	},

	close: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const message = await closeWave(token, guild.id);
		if (message) return fail(502, { message });

		return { closed: true };
	},

	remove: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const waveId = String((await event.request.formData()).get('waveId') ?? '');
		if (!waveId) return fail(400, { message: 'That wave could not be read, try again.' });

		const message = await deleteWave(token, guild.id, waveId);
		if (message) return fail(502, { message });

		return { removed: true };
	}
};
