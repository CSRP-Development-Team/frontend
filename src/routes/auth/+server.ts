import { redirect } from '@sveltejs/kit';
import { isDepartmentsHost } from '$lib/departments';
import { departmentsCookie, departmentsUrl } from '$lib/server/departments';
import {
	clearSessionCookie,
	desktopCookie,
	getSession,
	returnCookie,
	safeReturnTo,
	sessionCookie,
	sessionMaxAge
} from '$lib/server/session';
import type { RequestHandler } from './$types';

const desktopScheme = 'csrp-moderation://auth';

function escape(value: string): string {
	return value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

function handoff(token: string): Response {
	const target = `${desktopScheme}?token=${encodeURIComponent(token)}`;
	const safe = escape(target);

	const body = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="robots" content="noindex" />
		<title>Signed in</title>
		<style>
			body {
				margin: 0;
				min-height: 100vh;
				display: grid;
				place-items: center;
				background: #050505;
				color: #f4f4f5;
				font-family: ui-sans-serif, system-ui, sans-serif;
				text-align: center;
				padding: 24px;
			}
			p {
				color: #a1a1aa;
				max-width: 30rem;
				line-height: 1.6;
			}
			a {
				color: #f4f4f5;
			}
		</style>
	</head>
	<body>
		<main>
			<h1>You are signed in</h1>
			<p>CSRP Moderation is opening on your desktop. You can close this tab.</p>
			<p><a href="${safe}">Open it again</a> if nothing happened.</p>
		</main>
		<script>
			location.replace(${JSON.stringify(target)});
		</script>
	</body>
</html>`;

	return new Response(body, {
		headers: {
			'content-type': 'text/html; charset=utf-8',
			'cache-control': 'no-store',
			'referrer-policy': 'no-referrer'
		}
	});
}

function withNotice(path: string, origin: string): string {
	const target = new URL(path, origin);
	target.searchParams.set('login', 'success');
	return `${target.pathname}${target.search}`;
}

export const GET: RequestHandler = async ({ url, cookies }) => {
	const token = url.searchParams.get('token') ?? '';
	const departments = isDepartmentsHost(url.hostname);
	const returnTo = safeReturnTo(
		departments ? url.searchParams.get('returnTo') || '/' : cookies.get(returnCookie)
	);
	cookies.delete(returnCookie, { path: '/' });

	if (!token) redirect(303, '/?error=login');

	if ((await getSession(token)) === 'invalid') redirect(303, '/?error=login');

	if (cookies.get(desktopCookie)) {
		cookies.delete(desktopCookie, { path: '/' });
		return handoff(token);
	}

	const handoffTo = departments ? '' : (cookies.get(departmentsCookie) ?? '');
	if (handoffTo) cookies.delete(departmentsCookie, { path: '/' });

	clearSessionCookie(cookies, url);
	cookies.set(sessionCookie, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: sessionMaxAge
	});

	if (handoffTo) {
		const target = new URL('/auth', departmentsUrl());
		target.searchParams.set('token', token);
		target.searchParams.set('returnTo', safeReturnTo(handoffTo));
		redirect(303, target.toString());
	}

	redirect(303, departments ? returnTo : withNotice(returnTo, url.origin));
};
