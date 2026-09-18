import { error } from '@sveltejs/kit';
import { getMapImage, mapTtl, mapVariants } from '$lib/server/maps';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const variant = params.variant ?? '';
	if (!mapVariants.includes(variant)) error(400, 'unknown map variant');

	const image = await getMapImage(variant);
	if (!image) error(502, 'failed to fetch the map image');

	return new Response(new Uint8Array(image), {
		headers: {
			'content-type': 'image/png',
			'cache-control': `public, max-age=${mapTtl}, immutable`
		}
	});
};
