import { error, fail } from '@sveltejs/kit';
import { authorizeAction, authorizeGuild } from '$lib/server/dashboard';
import { getInactivity, reinstateMember, terminateMember, voidPoint } from '$lib/server/inactivity';
import { getSettings, group, num } from '$lib/server/settings';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { token, guild } = await authorizeGuild(event);

	const members = await getInactivity(token, guild.id);
	if (!members) error(502, 'Your inactivity points are unavailable right now, try again shortly.');

	const raw = await getSettings(token, guild.id);
	const stored = raw ? group(raw, 'inactivity_notices') : {};

	return {
		members,
		stripRoles: stored.strip_roles === true,
		thresholds: {
			warning: Math.max(1, num(stored.warning_points, 1)),
			strike: Math.max(1, num(stored.strike_points, 2)),
			termination: Math.max(1, num(stored.termination_points, 6))
		}
	};
};

export const actions: Actions = {
	void: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const pointId = String((await event.request.formData()).get('pointId') ?? '');
		if (!pointId) return fail(400, { message: 'That point could not be read, try again.' });

		const message = await voidPoint(token, guild.id, pointId);
		if (message) return fail(502, { message });

		return { voided: true };
	},

	terminate: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const userId = String((await event.request.formData()).get('userId') ?? '');
		if (!/^\d+$/.test(userId))
			return fail(400, { message: 'That member could not be read, try again.' });

		const message = await terminateMember(token, guild.id, userId);
		if (message) return fail(502, { message });

		return { terminated: true };
	},

	reinstate: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const userId = String((await event.request.formData()).get('userId') ?? '');
		if (!/^\d+$/.test(userId))
			return fail(400, { message: 'That member could not be read, try again.' });

		const message = await reinstateMember(token, guild.id, userId);
		if (message) return fail(502, { message });

		return { reinstated: true };
	}
};
