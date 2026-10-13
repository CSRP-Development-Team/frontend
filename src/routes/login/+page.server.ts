import { fail, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { env as publicEnv } from '$env/dynamic/public';
import { isDepartmentsHost } from '$lib/departments';
import { departmentsCookie, siteUrl } from '$lib/server/departments';
import { desktopCookie, returnCookie, safeReturnTo, sessionCookie } from '$lib/server/session';
import type { Actions, PageServerLoad } from './$types';

const verifyUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

async function verify(token: string, ip: string): Promise<boolean> {
	if (!env.TURNSTILE_SECRET_KEY) return true;
	if (!token) return false;

	let response: Response;
	try {
		response = await fetch(verifyUrl, {
			method: 'POST',
			body: new URLSearchParams({
				secret: env.TURNSTILE_SECRET_KEY,
				response: token,
				remoteip: ip
			}),
			signal: AbortSignal.timeout(5000)
		});
	} catch {
		return false;
	}

	if (!response.ok) return false;

	const body = (await response.json().catch(() => null)) as {
		success?: boolean;
		'error-codes'?: string[];
	} | null;

	if (body?.success !== true) console.error('turnstile rejected:', body?.['error-codes'] ?? body);

	return body?.success === true;
}

export const load: PageServerLoad = async ({ cookies, locals, url }) => {
	const returnTo = safeReturnTo(url.searchParams.get('returnTo'));
	const desktop = url.searchParams.get('desktop') === '1';
	const departments = url.searchParams.get('departments') === '1';

	if (isDepartmentsHost(url.hostname)) {
		const back = safeReturnTo(url.searchParams.get('returnTo') || '/');
		redirect(303, `${siteUrl()}/login?departments=1&returnTo=${encodeURIComponent(back)}`);
	}

	if (departments)
		cookies.set(departmentsCookie, returnTo, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 600
		});

	if (desktop)
		cookies.set(desktopCookie, '1', {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 600
		});

	if (await locals.session) {
		const token = cookies.get(sessionCookie);
		if ((desktop || departments) && token)
			redirect(303, `/auth?token=${encodeURIComponent(token)}`);
		redirect(303, returnTo);
	}

	return { returnTo, desktop, siteKey: publicEnv.PUBLIC_TURNSTILE_SITE_KEY ?? '' };
};

export const actions: Actions = {
	default: async ({ cookies, getClientAddress, request }) => {
		const data = await request.formData();
		const returnTo = safeReturnTo(data.get('returnTo')?.toString());

		if (!(await verify(data.get('cf-turnstile-response')?.toString() ?? '', getClientAddress())))
			return fail(400, { message: 'Verification failed, please try again.' });

		cookies.set(returnCookie, returnTo, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 600
		});

		redirect(303, `${env.BACKEND_PUBLIC_URL || env.VITE_INTERNAL_URL}/Auth/Discord`);
	}
};
