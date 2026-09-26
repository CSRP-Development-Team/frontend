export interface Proof {
	label: string;
	url: string;
	uploaded: boolean;
	kind: 'image' | 'video' | 'link';
}

const pattern = /\[([^\]]*)]\((https?:\/\/[^)\s]+)\)/g;
const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif'];
const videoExtensions = ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v'];

function extension(url: string): string {
	const path = url.split(/[?#]/)[0];
	const dot = path.lastIndexOf('.');
	return dot > path.lastIndexOf('/') ? path.slice(dot + 1).toLowerCase() : '';
}

function kindOf(url: string): Proof['kind'] {
	const ext = extension(url);
	if (imageExtensions.includes(ext)) return 'image';
	if (videoExtensions.includes(ext)) return 'video';
	return 'link';
}

function labelOf(text: string): string {
	return text.replace(/^proof\s*-\s*/i, '').trim() || 'Proof';
}

export function toProof(label: string, url: string): Proof {
	return {
		label: labelOf(label),
		url,
		uploaded: url.includes('/FileProxy/'),
		kind: kindOf(url)
	};
}

function isProof(label: string, url: string): boolean {
	return url.includes('/FileProxy/') || /^proof\b/i.test(label.trim());
}

export function extractProofs(text: string): Proof[] {
	return [...text.matchAll(pattern)]
		.filter((match) => isProof(match[1] ?? '', match[2]))
		.map((match) => toProof(match[1] ?? '', match[2]));
}

export function stripProofs(text: string): string {
	return text
		.replace(pattern, (whole, label: string, url: string) => (isProof(label, url) ? '' : whole))
		.split('\n')
		.map((line) => line.replace(/[ \t]+/g, ' ').trim())
		.filter(Boolean)
		.join('\n');
}

export function withProofs(text: string, proofs: Proof[]): string {
	const links = proofs.map((proof) => `[Proof - ${proof.label}](${proof.url})`);
	return [text.trim(), ...links].filter(Boolean).join('\n');
}

export function downloadHref(proof: Proof): string {
	if (!proof.uploaded) return proof.url;

	const ext = extension(proof.url);
	const name = proof.label.replace(/[^\w .-]+/g, '').trim() || 'proof';
	const file = ext && !name.toLowerCase().endsWith(`.${ext}`) ? `${name}.${ext}` : name;
	return `${proof.url}?download=${encodeURIComponent(file)}`;
}

export async function uploadProof(
	guildId: string,
	file: File
): Promise<{ proof: Proof } | { message: string }> {
	const body = new FormData();
	body.append('file', file);

	try {
		const response = await fetch(`/api/upload/${guildId}`, { method: 'POST', body });
		const payload = (await response.json().catch(() => null)) as {
			url?: string;
			message?: string;
		} | null;

		if (!response.ok || !payload?.url) {
			return { message: payload?.message || 'That upload did not go through, try again shortly.' };
		}

		return { proof: toProof(file.name.replace(/\.[^.]+$/, ''), payload.url) };
	} catch {
		return { message: 'That upload did not go through, try again shortly.' };
	}
}
