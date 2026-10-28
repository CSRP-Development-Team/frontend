import { error, fail, redirect } from '@sveltejs/kit';
import {
	descriptionLimit,
	titleLimit,
	type ApplicationForm,
	type ApplicationResponse
} from '$lib/applications';
import {
	commentOnResponse,
	createApplication,
	deleteApplication,
	deleteResponse,
	getApplication,
	getApplications,
	getHistory,
	reviewResponse,
	saveApplication
} from '$lib/server/applications';
import { authorizeAction, authorizeGuild } from '$lib/server/dashboard';
import type { Actions, PageServerLoad } from './$types';

export interface ResponseCounts {
	total: number;
	pending: number;
	latest: number;
}

function countFor(responses: ApplicationResponse[]): ResponseCounts {
	const latest = responses.reduce((newest, entry) => {
		const stamp = Date.parse(entry.submittedAt);
		return Number.isFinite(stamp) ? Math.max(newest, Math.round(stamp / 1000)) : newest;
	}, 0);

	return {
		total: responses.length,
		pending: responses.filter((entry) => entry.reviewStatus === 'unreviewed').length,
		latest
	};
}

async function countAll(
	history: Promise<ApplicationResponse[] | null>,
	applications: ApplicationForm[]
): Promise<Record<string, ResponseCounts>> {
	const responses = (await history) ?? [];

	return Object.fromEntries(
		applications.map((form) => [
			form.id,
			countFor(responses.filter((entry) => entry.applicationID === form.id))
		])
	);
}

function checkDetails(title: string, description: string): string | null {
	if (!title) return 'Give this application a title.';
	if (title.length > titleLimit) return `Keep the title under ${titleLimit} characters.`;
	if (description.length > descriptionLimit) {
		return `Keep the description under ${descriptionLimit} characters.`;
	}

	return null;
}

export const load: PageServerLoad = async (event) => {
	const { token, guild } = await authorizeGuild(event);

	const access = await getApplications(token, guild.id);
	if (!access) error(502, 'Your applications are unavailable right now, try again shortly.');

	const history = getHistory(token, guild.id);

	return {
		applications: access.applications,
		isApplicationReviewer: access.isApplicationReviewer,
		counts: countAll(history, access.applications),
		history
	};
};

export const actions: Actions = {
	create: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const title = String(form.get('title') ?? '').trim();
		const description = String(form.get('description') ?? '').trim();

		const problem = checkDetails(title, description);
		if (problem) return fail(400, { message: problem });

		const id = await createApplication(token, guild.id, title, description);
		if (!id) return fail(502, { message: 'Could not create that application, try again shortly.' });

		redirect(303, `/${guild.id}/dashboard/applications/${id}`);
	},

	duplicate: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const sourceId = String((await event.request.formData()).get('id') ?? '');
		if (!sourceId) return fail(400, { message: 'Unknown application.' });

		const source = await getApplication(token, guild.id, sourceId);
		if (!source) return fail(502, { message: 'Could not read that application.' });

		const title = `Copy of ${source.title}`.slice(0, titleLimit);
		const problem = checkDetails(title, source.description);
		if (problem) return fail(400, { message: problem });

		const id = await createApplication(token, guild.id, title, source.description);
		if (!id) return fail(502, { message: 'Could not copy that application, try again shortly.' });

		const message = await saveApplication(token, guild.id, {
			...source,
			id,
			guildID: guild.id,
			title
		});
		if (message) return fail(502, { message });

		redirect(303, `/${guild.id}/dashboard/applications/${id}`);
	},

	review: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const responseID = String(form.get('responseID') ?? '');
		const status = String(form.get('status') ?? '');
		const reason = String(form.get('reason') ?? '').trim();
		const staged = form.get('staged') === 'on';

		if (!responseID) return fail(400, { message: 'Unknown response.' });
		if (status !== 'approved' && status !== 'denied') {
			return fail(400, { message: 'Pick approve or deny.' });
		}

		const existing = await getHistory(token, guild.id);
		const current = existing?.find((entry) => entry.responseID === responseID);
		if (current && current.reviewStatus !== 'unreviewed' && !current.staged) {
			return fail(409, { message: 'That decision was already sent and cannot be changed.' });
		}

		const message = await reviewResponse(token, guild.id, responseID, status, reason, staged);
		if (message) return fail(502, { message });

		return { reviewed: responseID };
	},

	comment: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const responseID = String(form.get('responseID') ?? '');
		const content = String(form.get('content') ?? '').trim();

		if (!responseID) return fail(400, { message: 'Unknown response.' });
		if (!content) return fail(400, { message: 'Write a comment first.' });

		const message = await commentOnResponse(token, guild.id, responseID, content.slice(0, 1000));
		if (message) return fail(502, { message });

		return { commented: responseID };
	},

	deleteResponse: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const responseID = String((await event.request.formData()).get('responseID') ?? '');
		if (!responseID) return fail(400, { message: 'Unknown response.' });

		const message = await deleteResponse(token, guild.id, responseID);
		if (message) return fail(502, { message });

		return { removed: responseID };
	},

	remove: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const id = String((await event.request.formData()).get('id') ?? '');
		if (!id) return fail(400, { message: 'Unknown application.' });

		const message = await deleteApplication(token, guild.id, id);
		if (message) return fail(502, { message });

		return { removed: id };
	}
};
