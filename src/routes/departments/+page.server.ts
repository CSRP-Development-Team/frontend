import { redirect } from '@sveltejs/kit';
import { departmentHref } from '$lib/departments';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent, url }) => {
	const { mine } = await parent();
	if (mine.length === 1) redirect(303, departmentHref(url, mine[0].id));
};
