export const mapSize = 3121;

// 0,0 is the centre of the official map image, confirmed by the terrain
// bounding box sitting on the image centre.
export const mapOrigin = mapSize / 2;

// Pixels per location unit. The API docs give no conversion, only that the
// images are 3121 square and centred on the origin, so this is measured: the
// docs' worked example puts -420, 275 in postal 403, which sits about 675
// pixels left of centre and 375 below it. That gives roughly 1.5, and the two
// axes disagree enough that it wants confirming against a known position.
export const mapScale = 1.5;

export function mapPercent(value: number): number {
	return ((mapOrigin + value * mapScale) / mapSize) * 100;
}

// One colour per ER:LC team, so a dot says which side someone is on at a
// glance. Flagged players override this with yellow.
export const teamColours: Record<string, string> = {
	Civilian: '#94a3b8',
	Police: '#3b82f6',
	Sheriff: '#a16207',
	Fire: '#ef4444',
	DOT: '#f97316',
	Jail: '#a855f7'
};

export const flagColour = '#facc15';
