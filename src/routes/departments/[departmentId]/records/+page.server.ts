import { error, fail } from '@sveltejs/kit';
import { getRecords, recordAction } from '$lib/server/departments';
import { throttle, throttleMessage } from '$lib/server/ratelimit';
import { requireToken } from '$lib/server/session';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const before = Math.max(0, Number(url.searchParams.get('before')) || 0);
	const found = await getRecords(requireToken(locals, url), params.departmentId, before);
	if (!found) error(403, "You cannot see this department's records.");

	return { ...found, before };
};

export const actions: Actions = {
	decide: async ({ locals, params, request, url }) => {
		const token = requireToken(locals, url);

		const wait = throttle(`action:${token}:${params.departmentId}`);
		if (wait) return fail(429, { message: throttleMessage(wait) });

		const form = await request.formData();
		const message = await recordAction(
			token,
			params.departmentId,
			String(form.get('recordId') ?? ''),
			'decide',
			{ reason: String(form.get('reason') ?? ''), accept: form.get('accept') === '1' }
		);
		if (message) return fail(400, { message });

		return { done: true };
	}
};
