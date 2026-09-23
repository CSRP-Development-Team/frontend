import { familyFor, getRelease } from '$lib/server/releases';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, setHeaders }) => {
	const release = await getRelease();

	setHeaders({ 'cache-control': 'no-store' });

	return {
		release,
		family: familyFor(request.headers.get('user-agent') ?? '')
	};
};
