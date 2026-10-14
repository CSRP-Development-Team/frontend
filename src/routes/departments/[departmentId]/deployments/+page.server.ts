import { error, fail } from '@sveltejs/kit';
import { deploymentAction, getDeployments } from '$lib/server/departments';
import { throttle, throttleMessage } from '$lib/server/ratelimit';
import { requireToken } from '$lib/server/session';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const before = Math.max(0, Number(url.searchParams.get('before')) || 0);
	const found = await getDeployments(requireToken(locals, url), params.departmentId, before);
	if (!found) error(502, 'Deployments are unavailable right now, try again shortly.');

	return { ...found, before };
};

async function act(
	event: RequestEvent,
	action: 'start' | 'end' | 'attend' | 'request' | 'exclude' | 'include' | 'remove'
) {
	const token = requireToken(event.locals, event.url);

	const wait = throttle(`action:${token}:${event.params.departmentId}`);
	if (wait) return fail(429, { message: throttleMessage(wait) });

	const form = await event.request.formData();
	const message = await deploymentAction(token, event.params.departmentId, action, {
		deployment_id: String(form.get('deploymentId') ?? ''),
		user_id: String(form.get('userId') ?? '')
	});
	if (message) return fail(400, { message });

	return { done: action };
}

export const actions: Actions = {
	start: (event) => act(event, 'start'),
	end: (event) => act(event, 'end'),
	attend: (event) => act(event, 'attend'),
	request: (event) => act(event, 'request'),
	exclude: (event) => act(event, 'exclude'),
	include: (event) => act(event, 'include'),
	remove: (event) => act(event, 'remove')
};
