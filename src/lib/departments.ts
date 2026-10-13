export interface DepartmentRank {
	id: string;
	name: string;
	role_id: string;
}

export interface DepartmentAccessRole {
	id: string;
	name: string;
	role_ids: string[];
	permissions: string[];
}

export interface DepartmentServer {
	id: string;
	name: string;
	iconUrl: string;
	members: number;
}

export interface Department {
	id: string;
	mainGuildId: string;
	guildId: string;
	name: string;
	shortName: string;
	colour: string;
	team: string;
	ranks: DepartmentRank[];
	accessRoles: DepartmentAccessRole[];
	createdAt: number;
	server: DepartmentServer | null;
	permissions: string[];
}

export interface DepartmentDetails {
	name: string;
	short_name: string;
	colour: string;
	team: string;
}

export interface LinkableServer {
	id: string;
	name: string;
	iconUrl: string;
}

const passthrough = /^\/(departments|auth|login|logout|api|_app)(\/|$)/;

export function isDepartmentsHost(hostname: string): boolean {
	return hostname.startsWith('departments.');
}

export function departmentsPath(pathname: string): string {
	if (passthrough.test(pathname) || /\.[a-z0-9]+$/i.test(pathname)) return pathname;
	return pathname === '/' ? '/departments' : `/departments${pathname}`;
}

export function departmentHref(url: URL, path = ''): string {
	const suffix = path ? `/${path}` : '';
	return isDepartmentsHost(url.hostname) ? suffix || '/' : `/departments${suffix}`;
}

export function initials(name: string): string {
	return (
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((word) => word[0]?.toUpperCase() ?? '')
			.join('') || '?'
	);
}
