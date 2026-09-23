import { error, redirect } from '@sveltejs/kit';
import { assetLocation, getRelease } from '$lib/server/releases';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const id = Number(params.assetID);
	if (!Number.isSafeInteger(id) || id <= 0) error(404, 'That download does not exist.');

	const release = await getRelease();
	const asset = release?.downloads.find((download) => download.id === id);
	if (!asset) error(404, 'That download does not exist.');

	const location = await assetLocation(asset.id);
	if (!location) error(502, 'That download is unavailable right now, try again shortly.');

	if (typeof location === 'string') redirect(302, location);

	return new Response(location.body, {
		headers: {
			'content-type': 'application/octet-stream',
			'content-disposition': `attachment; filename="${asset.name.replace(/"/g, '')}"`,
			'content-length': String(asset.size),
			'cache-control': 'no-store'
		}
	});
};
