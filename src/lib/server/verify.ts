import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';

const fallbackUrl = 'https://robloxverify.officialcaliforniastateroleplay.com';

let announced = false;

function fingerprint(secret: string): string {
	return createHash('sha256').update(secret).digest('hex').slice(0, 8);
}

function target(): string {
	return env.VERIFY_URL || fallbackUrl;
}

function announce(): void {
	if (announced) return;
	announced = true;

	if (!env.VERIFY_SECRET) {
		console.warn(
			`verify: VERIFY_SECRET is not set on this process, ROBLOX linking is disabled (target ${target()}). ` +
				'adapter-node does not read .env, so set it wherever VITE_INTERNAL_URL is defined, then restart.'
		);
		return;
	}

	console.warn(
		`verify: ready, target ${target()}, secret fingerprint ${fingerprint(env.VERIFY_SECRET)}, environment ${env.ENVIRONMENT || 'production'}`
	);
}

function sign(discordId: string): string {
	if (!env.VERIFY_SECRET) return '';
	return createHmac('sha256', env.VERIFY_SECRET).update(discordId).digest('hex');
}

function build(state: string, signature: string, panel: boolean): string {
	const url = new URL('/login', target());

	url.searchParams.set('state', state);
	url.searchParams.set('sig', signature);
	if (panel) url.searchParams.set('panel', 'true');
	if (env.ENVIRONMENT === 'staging') url.searchParams.set('staging', 'true');
	if (env.ENVIRONMENT === 'affiliates') url.searchParams.set('affiliates', 'true');

	return url.toString();
}

export function verifyUrl(discordId: string, panel = false): string {
	announce();

	if (!discordId) {
		console.warn('verify: the session has no discord id, cannot build a link url');
		return '';
	}

	const signature = sign(discordId);
	if (!signature) return '';

	return build(discordId, signature, panel);
}

export function retryUrl(state: string, signature: string, panel = false): string {
	announce();

	if (!state && !signature) return '';
	if (!/^\d+$/.test(state) || !/^[0-9a-f]{64}$/.test(signature)) {
		console.warn(
			`verify: retry rejected, malformed state or signature (state ${state || 'missing'})`
		);
		return '';
	}

	const expected = sign(state);
	if (!expected) return '';

	const given = Buffer.from(signature, 'hex');
	const wanted = Buffer.from(expected, 'hex');
	if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
		console.warn(
			`verify: retry rejected for ${state}, signature does not match this secret (fingerprint ${fingerprint(env.VERIFY_SECRET ?? '')})`
		);
		return '';
	}

	return build(state, signature, panel);
}
