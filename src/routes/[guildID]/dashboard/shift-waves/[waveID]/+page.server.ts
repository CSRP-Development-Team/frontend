import { error } from '@sveltejs/kit';
import { authorizeGuild } from '$lib/server/dashboard';
import { getWave } from '$lib/server/waves';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const { token, guild } = await authorizeGuild(event);

	const wave = await getWave(token, guild.id, event.params.waveID);
	if (!wave) error(404, 'That wave no longer exists.');

	return { wave };
};
