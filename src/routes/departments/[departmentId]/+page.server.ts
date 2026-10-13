import { error, fail } from '@sveltejs/kit';
import { getShifts, shiftAction } from '$lib/server/departments';
import { throttle, throttleMessage } from '$lib/server/ratelimit';
import { requireToken } from '$lib/server/session';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const shifts = await getShifts(requireToken(locals, url), params.departmentId);
	if (!shifts) error(502, 'Shifts are unavailable right now, try again shortly.');

	return shifts;
};

async function act(event: RequestEvent, action: 'start' | 'break' | 'end') {
	const token = requireToken(event.locals, event.url);

	const wait = throttle(`action:${token}:${event.params.departmentId}`);
	if (wait) return fail(429, { message: throttleMessage(wait) });

	const form = await event.request.formData();
	const message = await shiftAction(
		token,
		event.params.departmentId,
		action,
		String(form.get('typeId') ?? '')
	);
	if (message) return fail(400, { message });

	return { done: action };
}

export const actions: Actions = {
	start: (event) => act(event, 'start'),
	break: (event) => act(event, 'break'),
	end: (event) => act(event, 'end')
};
