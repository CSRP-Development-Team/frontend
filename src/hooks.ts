import type { Reroute } from '@sveltejs/kit';
import { departmentsPath, isDepartmentsHost } from '$lib/departments';

export const reroute: Reroute = ({ url }) => {
	if (isDepartmentsHost(url.hostname)) return departmentsPath(url.pathname);
};
