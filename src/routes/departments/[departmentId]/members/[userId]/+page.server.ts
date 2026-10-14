import { error, fail } from '@sveltejs/kit';
import { getMemberRecord, memberAction, recordAction } from '$lib/server/departments';
import { throttle, throttleMessage } from '$lib/server/ratelimit';
import { requireToken } from '$lib/server/session';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const found = await getMemberRecord(
		requireToken(locals, url),
		params.departmentId,
		params.userId
	);
	if (!found.record) {
		error(found.status === 403 || found.status === 404 ? found.status : 502, found.message);
	}

	return { ...found.record, me: (await locals.session)?.discordId ?? '' };
};

async function run(
	event: RequestEvent,
	act: (token: string, form: FormData) => Promise<string | null>
) {
	const token = requireToken(event.locals, event.url);

	const wait = throttle(`action:${token}:${event.params.departmentId}`);
	if (wait) return fail(429, { message: throttleMessage(wait) });

	const message = await act(token, await event.request.formData());
	if (message) return fail(400, { message });

	return { done: true };
}

const reasonOf = (form: FormData) => String(form.get('reason') ?? '');
const recordOf = (form: FormData) => String(form.get('recordId') ?? '');

export const actions: Actions = {
	rank: (event) =>
		run(event, (token, form) =>
			memberAction(token, event.params.departmentId, event.params.userId, 'Rank', {
				rank_id: String(form.get('rankId') ?? ''),
				reason: reasonOf(form)
			})
		),

	infract: (event) =>
		run(event, (token, form) =>
			memberAction(token, event.params.departmentId, event.params.userId, 'Infract', {
				type_id: String(form.get('typeId') ?? ''),
				reason: reasonOf(form)
			})
		),

	revoke: (event) =>
		run(event, (token, form) =>
			recordAction(token, event.params.departmentId, recordOf(form), 'revoke', {
				reason: reasonOf(form)
			})
		),

	appeal: (event) =>
		run(event, (token, form) =>
			recordAction(token, event.params.departmentId, recordOf(form), 'appeal', {
				reason: reasonOf(form)
			})
		),

	decide: (event) =>
		run(event, (token, form) =>
			recordAction(token, event.params.departmentId, recordOf(form), 'decide', {
				reason: reasonOf(form),
				accept: form.get('accept') === '1'
			})
		)
};
