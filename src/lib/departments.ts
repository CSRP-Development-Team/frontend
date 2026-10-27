export interface DepartmentRank {
	id: string;
	name: string;
	role_id: string;
	quota: number | null;
	host_quota: number | null;
	attend_quota: number | null;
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

export interface ShiftType {
	id: string;
	name: string;
	role_id: string;
	allowed_role_ids: string[];
}

export interface ShiftSettings {
	log_channel: string;
	on_duty_role: string;
	types: ShiftType[];
	week_day: number;
	week_hour: number;
	time_zone: string;
	quota: number;
}

export interface DepartmentShift {
	id: string;
	user_id: string;
	type_id: string;
	type_name: string;
	callsign: string;
	started_at: number;
	ended_at: number;
	on_break: boolean;
	break_seconds: number;
	seconds: number;
	adjustment: boolean;
	voided: boolean;
	added_by: string;
}

export interface DutyState {
	active: DepartmentShift | null;
	week_seconds: number;
	week_shifts: number;
	quota: number;
	week_start: number;
	week_end: number;
	types: { id: string; name: string }[];
	needs_type: boolean;
	callsign: string;
	can_use: boolean;
}

export interface OnDuty extends DepartmentShift {
	name: string;
	avatar_url: string;
	rank_name: string;
}

export interface WeekRow {
	user_id: string;
	name: string;
	username: string;
	avatar_url: string;
	rank_name: string;
	rank_index: number;
	callsign: string;
	seconds: number;
	shifts: number;
	hosted: number;
	can_host: boolean;
	attended: number;
	quota: number;
	host_quota: number;
	attend_quota: number;
	met_quota: boolean;
	on_duty: boolean;
	on_leave: boolean;
}

export interface DepartmentMember {
	user_id: string;
	username: string;
	name: string;
	avatar_url: string;
	in_server: boolean;
	rank_id: string;
	rank_name: string;
	rank_index: number;
	callsign: string;
	requested: string;
	requested_at: number;
}

export const weekdays = [
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
	'Sunday'
];

export function stopwatch(seconds: number): string {
	const total = Math.max(0, Math.floor(seconds));
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);

	if (hours) return `${hours}h ${minutes}m ${total % 60}s`;
	if (minutes) return `${minutes}m ${total % 60}s`;
	return `${total}s`;
}

export interface InfractionType {
	id: string;
	name: string;
	add_roles: string[];
	remove_roles: string[];
	strip_ranks: boolean;
}

export interface RecordSettings {
	promotion_channel: string;
	infraction_channel: string;
	dm_members: boolean;
	types: InfractionType[];
}

export interface RecordAppeal {
	reason: string;
	at: number;
	status: 'pending' | 'accepted' | 'denied';
	decided_by: string;
	decided_at: number;
	decision_reason: string;
}

export interface DepartmentRecord {
	id: string;
	number: number;
	user_id: string;
	kind: 'promotion' | 'demotion' | 'infraction';
	from_rank: string;
	to_rank: string;
	type_id: string;
	type_name: string;
	reason: string;
	issued_by: string;
	issued_at: number;
	revoked: boolean;
	revoked_by: string;
	revoked_at: number;
	revoke_reason: string;
	appeal: RecordAppeal | null;
	name: string;
	avatar_url: string;
	issued_by_name: string;
}

export const recordManagers = ['promotions.manage', 'infractions.manage', 'appeals.manage'];

export interface DeploymentSettings {
	channel: string;
	ping_role: string;
	log_channel: string;
	title: string;
	message: string;
	image_url: string;
	host_quota: number;
	attend_quota: number;
	request_channel: string;
	request_ping_role: string;
	request_cooldown: number;
}

export interface LoaSettings {
	enabled: boolean;
	channel: string;
	ping_role: string;
	role: string;
	max_days: number;
}

export interface DeploymentPerson {
	user_id: string;
	name: string;
	avatar_url: string;
	callsign: string;
}

export interface DepartmentDeployment {
	id: string;
	number: number;
	host_id: string;
	host: DeploymentPerson;
	started_at: number;
	ended_at: number;
	ended_by: string;
	attendees: (DeploymentPerson & { at: number })[];
	excluded: boolean;
	excluded_by: string;
	channel_id: string;
	message_id: string;
}

export interface DeploymentCounts {
	user_id: string;
	hosted: number;
	attended: number;
	host_quota: number;
	attend_quota: number;
}
