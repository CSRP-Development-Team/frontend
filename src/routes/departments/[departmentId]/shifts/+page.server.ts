import { error, fail } from '@sveltejs/kit';
import { getHistory, getWeek, manageShift } from '$lib/server/departments';
import { throttle, throttleMessage } from '$lib/server/ratelimit';
import { requireToken } from '$lib/server/session';
import type { Actions, PageServerLoad } from './$types';

function weekOffset(value: unknown): number {
	return Math.max(0, Math.min(520, Number(value) || 0));
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const token = requireToken(locals, url);
	const offset = weekOffset(url.searchParams.get('week'));

	const week = await getWeek(token, params.departmentId, offset);
	if (!week) error(502, 'Shifts are unavailable right now, try again shortly.');

	return { offset, week, me: (await locals.session)?.discordId ?? '' };
};

export const actions: Actions = {
	history: async ({ locals, params, request, url }) => {
		const token = requireToken(locals, url);
		const form = await request.formData();

		const history = await getHistory(
			token,
			params.departmentId,
			String(form.get('userId') ?? ''),
			weekOffset(form.get('week'))
		);
		if (!history) return fail(403, { message: 'You cannot see those shifts.' });

		return { history };
	},

	manage: async ({ locals, params, request, url }) => {
		const token = requireToken(locals, url);

		const wait = throttle(`action:${token}:${params.departmentId}`);
		if (wait) return fail(429, { message: throttleMessage(wait) });

		const form = await request.formData();
		const message = await manageShift(token, params.departmentId, {
			action: String(form.get('action') ?? ''),
			user_id: String(form.get('userId') ?? ''),
			type_id: String(form.get('typeId') ?? ''),
			seconds: Number(form.get('seconds') ?? 0) || 0,
			shift_id: String(form.get('shiftId') ?? '')
		});
		if (message) return fail(400, { message });

		return { done: true };
	}
};
