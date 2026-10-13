import { error } from '@sveltejs/kit';
import { getMyDepartments } from '$lib/server/departments';
import { requireToken } from '$lib/server/session';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	const mine = await getMyDepartments(requireToken(locals, url));
	if (!mine) error(502, 'Your departments are unavailable right now, try again shortly.');

	return { mine };
};
