import { error, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import type { RequestHandler } from './$types';

const permissions = '8';
const scope = 'bot applications.commands';

export const GET: RequestHandler = ({ url }) => {
	const clientId = env.DISCORD_CLIENT_ID ?? '';
	if (!clientId) error(503, 'Invites are unavailable right now, try again shortly.');

	const authorize = new URL('https://discord.com/oauth2/authorize');
	authorize.searchParams.set('client_id', clientId);
	authorize.searchParams.set('permissions', permissions);
	authorize.searchParams.set('scope', scope);
	authorize.searchParams.set('response_type', 'code');
	authorize.searchParams.set('redirect_uri', `${url.origin}/invite/callback`);

	const tags = new URLSearchParams(
		[...url.searchParams].filter(([key]) => key.startsWith('utm_'))
	).toString();
	if (tags) authorize.searchParams.set('state', tags);

	redirect(302, authorize);
};
