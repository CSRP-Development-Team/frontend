import { error, fail } from '@sveltejs/kit';
import { authorizeAction, authorizeGuild } from '$lib/server/dashboard';
import {
	createDepartment,
	deleteDepartment,
	departmentsUrl,
	getDepartments,
	getLinkable,
	linkDepartment,
	unlinkDepartment,
	updateDepartment
} from '$lib/server/departments';
import type { DepartmentDetails } from '$lib/departments';
import type { Actions, PageServerLoad } from './$types';

function details(form: FormData): DepartmentDetails {
	return {
		name: String(form.get('name') ?? '').trim(),
		short_name: String(form.get('short_name') ?? '').trim(),
		colour: String(form.get('colour') ?? ''),
		team: String(form.get('team') ?? '')
	};
}

export const load: PageServerLoad = async (event) => {
	const { token, guild } = await authorizeGuild(event);

	const found = await getDepartments(token, guild.id);
	if (!found) error(502, 'Your departments are unavailable right now, try again shortly.');

	return {
		departments: found.departments,
		teams: found.teams,
		siteUrl: departmentsUrl(),
		linkable: getLinkable(token, guild.id)
	};
};

export const actions: Actions = {
	create: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const message = await createDepartment(
			token,
			guild.id,
			details(await event.request.formData())
		);
		if (message) return fail(400, { message });

		return { created: true };
	},

	update: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const message = await updateDepartment(
			token,
			guild.id,
			String(form.get('departmentId') ?? ''),
			details(form)
		);
		if (message) return fail(400, { message });

		return { updated: true };
	},

	remove: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const message = await deleteDepartment(token, guild.id, String(form.get('departmentId') ?? ''));
		if (message) return fail(400, { message });

		return { removed: true };
	},

	link: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const message = await linkDepartment(
			token,
			guild.id,
			String(form.get('departmentId') ?? ''),
			String(form.get('serverId') ?? '')
		);
		if (message) return fail(400, { message });

		return { linked: true };
	},

	unlink: async (event) => {
		const { token, guild, limited } = await authorizeAction(event);
		if (limited) return limited;

		const form = await event.request.formData();
		const message = await unlinkDepartment(token, guild.id, String(form.get('departmentId') ?? ''));
		if (message) return fail(400, { message });

		return { unlinked: true };
	}
};
