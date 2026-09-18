import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';

const fallbackUrl = 'https://robloxverify.officialcaliforniastateroleplay.com';

function sign(discordId: string): string {
	if (!env.VERIFY_SECRET) return '';
	return createHmac('sha256', env.VERIFY_SECRET).update(discordId).digest('hex');
}

function build(state: string, signature: string, panel: boolean): string {
	const url = new URL('/login', env.VERIFY_URL || fallbackUrl);

	url.searchParams.set('state', state);
	url.searchParams.set('sig', signature);
	if (panel) url.searchParams.set('panel', 'true');
	if (env.ENVIRONMENT === 'staging') url.searchParams.set('staging', 'true');
	if (env.ENVIRONMENT === 'affiliates') url.searchParams.set('affiliates', 'true');

	return url.toString();
}

export function verifyUrl(discordId: string, panel = false): string {
	const signature = sign(discordId);
	if (!discordId || !signature) return '';

	return build(discordId, signature, panel);
}

export function retryUrl(state: string, signature: string, panel = false): string {
	if (!/^\d+$/.test(state) || !/^[0-9a-f]{64}$/.test(signature)) return '';

	const expected = sign(state);
	if (!expected) return '';

	const given = Buffer.from(signature, 'hex');
	const wanted = Buffer.from(expected, 'hex');
	if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return '';

	return build(state, signature, panel);
}
