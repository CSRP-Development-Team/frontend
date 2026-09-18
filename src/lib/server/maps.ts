const base = 'https://api.erlc.gg/maps';

export const mapVariants = ['fall_postals', 'fall_blank', 'snow_postals', 'snow_blank'];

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
			const response = await fetch(`${base}/${variant}.png`, {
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
