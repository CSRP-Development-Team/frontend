import { error } from '@sveltejs/kit';
import { getLive } from '$lib/server/departments';
import { requireToken } from '$lib/server/session';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent, url }) => {
	const { department } = await parent();
	if (!department.permissions.includes('live.view')) {
		error(403, "You cannot see this department's members in game.");
	}

	const live = await getLive(requireToken(locals, url), params.departmentId);
	if (!live) error(502, 'The live view is unavailable right now, try again shortly.');

	return { live };
};
