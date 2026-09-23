import { env } from '$env/dynamic/private';
import type { Download, Family, Release } from '$lib/downloads';
import { TtlCache } from './cache';

interface Asset {
	id?: number;
	name?: string;
	size?: number;
}

interface Payload {
	tag_name?: string;
	name?: string;
	published_at?: string;
	assets?: Asset[];
}

const repo = env.DESKTOP_REPO || 'CSRP-Development-Team/desktop-app';
const ttl = 15 * 60 * 1000;
const timeout = 8000;

const cache = new TtlCache<Release | null>(ttl);
const key = 'latest';

function headers(accept: string): Record<string, string> {
	const value: Record<string, string> = {
		accept,
		'user-agent': 'csrp-moderation',
		'x-github-api-version': '2022-11-28'
	};

	if (env.DESKTOP_REPO_TOKEN) value.authorization = `Bearer ${env.DESKTOP_REPO_TOKEN}`;

	return value;
}

function familyOf(name: string): Family | null {
	const lower = name.toLowerCase();

	if (lower.endsWith('.exe') || lower.endsWith('.msi')) return 'windows';
	if (lower.endsWith('.dmg') || lower.endsWith('.app.tar.gz')) return 'macos';
	if (lower.endsWith('.appimage') || lower.endsWith('.deb') || lower.endsWith('.rpm'))
		return 'linux';

	return null;
}

function labelOf(name: string, family: Family): string {
	const lower = name.toLowerCase();

	if (family === 'windows') return lower.endsWith('.msi') ? 'Windows installer (MSI)' : 'Windows';

	if (family === 'macos') {
		if (lower.includes('universal')) return 'macOS';
		if (lower.includes('aarch64') || lower.includes('arm64')) return 'macOS (Apple Silicon)';
		if (lower.includes('x64') || lower.includes('x86_64')) return 'macOS (Intel)';
		return 'macOS';
	}

	if (lower.endsWith('.deb')) return 'Linux (Debian, Ubuntu)';
	if (lower.endsWith('.rpm')) return 'Linux (Fedora, RHEL)';

	return 'Linux (AppImage)';
}

const order: Record<Family, number> = { windows: 0, macos: 1, linux: 2 };

async function fetchRelease(): Promise<Release | null> {
	let response: Response;

	try {
		response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
			headers: headers('application/vnd.github+json'),
			signal: AbortSignal.timeout(timeout)
		});
	} catch (cause) {
		console.warn('Desktop release could not be read:', cause);
		return null;
	}

	if (!response.ok) {
		if (response.status !== 404) console.warn('Desktop release request failed:', response.status);
		return null;
	}

	const body = (await response.json().catch(() => null)) as Payload | null;
	if (!body) return null;

	const downloads: Download[] = [];
	for (const asset of body.assets ?? []) {
		const name = asset.name ?? '';
		const family = name && asset.id ? familyOf(name) : null;
		if (!family || !asset.id) continue;

		downloads.push({
			id: asset.id,
			name,
			family,
			label: labelOf(name, family),
			size: asset.size ?? 0
		});
	}

	if (!downloads.length) return null;

	downloads.sort((a, b) => order[a.family] - order[b.family] || a.label.localeCompare(b.label));

	return {
		version: body.tag_name || body.name || '',
		published: Date.parse(body.published_at ?? '') || 0,
		downloads
	};
}

export async function getRelease(): Promise<Release | null> {
	const cached = cache.get(key);
	if (cached !== undefined) return cached;

	const release = await cache.dedupe(key, fetchRelease);
	if (release) {
		cache.set(key, release);
		return release;
	}

	const stale = cache.stale(key);
	if (stale) return stale;

	cache.set(key, null, 60 * 1000);
	return null;
}

export async function assetLocation(id: number): Promise<string | Response | null> {
	let response: Response;

	try {
		response = await fetch(`https://api.github.com/repos/${repo}/releases/assets/${id}`, {
			headers: headers('application/octet-stream'),
			redirect: 'manual',
			signal: AbortSignal.timeout(timeout)
		});
	} catch (cause) {
		console.warn('Desktop download could not be started:', cause);
		return null;
	}

	const location = response.headers.get('location');
	if (location) return location;

	if (response.ok && response.body) return response;

	console.warn('Desktop download request failed:', response.status);
	return null;
}

export function familyFor(userAgent: string): Family | null {
	const lower = userAgent.toLowerCase();

	if (lower.includes('android') || lower.includes('iphone') || lower.includes('ipad')) return null;
	if (lower.includes('windows')) return 'windows';
	if (lower.includes('mac os x') || lower.includes('macintosh')) return 'macos';
	if (lower.includes('linux') || lower.includes('x11')) return 'linux';

	return null;
}
