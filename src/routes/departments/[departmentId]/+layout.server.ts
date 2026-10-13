import { error } from '@sveltejs/kit';
import { getOverview } from '$lib/server/departments';
import { requireToken } from '$lib/server/session';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, params, url }) => {
	const found = await getOverview(requireToken(locals, url), params.departmentId);
	if (!found.overview)
		error(found.status === 403 || found.status === 404 ? found.status : 502, found.message);

	return found.overview;
};
