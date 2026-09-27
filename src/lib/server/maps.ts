const base = 'https://api.erlc.gg/maps';

const sources: Record<string, string> = {
	sept2026: 'https://csrpmoderation.s3.us-east-1.amazonaws.com/InGame-Map-Sept2026.png',
	fall_postals: `${base}/fall_postals.png`,
	fall_blank: `${base}/fall_blank.png`,
	snow_postals: `${base}/snow_postals.png`,
	snow_blank: `${base}/snow_blank.png`
};

export const mapVariants = Object.keys(sources);

export const mapTtl = 60 * 60 * 24 * 7;

const timeout = 20_000;

const cache = new Map<string, ArrayBuffer>();
const pending = new Map<string, Promise<ArrayBuffer | null>>();

export async function getMapImage(variant: string): Promise<ArrayBuffer | null> {
	const cached = cache.get(variant);
	if (cached) return cached;

	const inflight = pending.get(variant);
	if (inflight) return inflight;

	const load = (async () => {
		try {
			const response = await fetch(sources[variant], {
				signal: AbortSignal.timeout(timeout)
			});
			if (!response.ok) return null;

			const body = await response.arrayBuffer();
			cache.set(variant, body);
			return body;
		} catch (cause) {
			console.warn(`map ${variant} failed:`, cause);
			return null;
		} finally {
			pending.delete(variant);
		}
	})();

	pending.set(variant, load);
	return load;
}
