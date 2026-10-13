import { error, fail } from '@sveltejs/kit';
import { assignCallsign, denyCallsign, getMembers, requestCallsign } from '$lib/server/departments';
import { throttle, throttleMessage } from '$lib/server/ratelimit';
import { requireToken } from '$lib/server/session';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const members = await getMembers(requireToken(locals, url), params.departmentId);
	if (!members) error(502, 'Members are unavailable right now, try again shortly.');

	return { members, me: (await locals.session)?.discordId ?? '' };
};

async function prepare(event: RequestEvent) {
	const token = requireToken(event.locals, event.url);
	const wait = throttle(`action:${token}:${event.params.departmentId}`);
	return { token, limited: wait ? fail(429, { message: throttleMessage(wait) }) : null };
}

export const actions: Actions = {
	assign: async (event) => {
		const { token, limited } = await prepare(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const message = await assignCallsign(
			token,
			event.params.departmentId,
			String(form.get('userId') ?? ''),
			String(form.get('callsign') ?? '')
		);
		if (message) return fail(400, { message });

		return { done: true };
	},

	deny: async (event) => {
		const { token, limited } = await prepare(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const message = await denyCallsign(
			token,
			event.params.departmentId,
			String(form.get('userId') ?? '')
		);
		if (message) return fail(400, { message });

		return { done: true };
	},

	request: async (event) => {
		const { token, limited } = await prepare(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const message = await requestCallsign(
			token,
			event.params.departmentId,
			String(form.get('callsign') ?? '')
		);
		if (message) return fail(400, { message });

		return { done: true };
	}
};
