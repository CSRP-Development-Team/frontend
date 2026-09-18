export const mapSize = 3121;

// Measured against live data, not the API docs. The docs say "0, 0 is the
// centre of the map", but a player reporting x 1961, z 1090 was in postal 908,
// whose label sits at pixel 1910, 1055 on the official image. That is the same
// point within a postal's width, so the values are already pixel coordinates
// on the 3121 square image with the origin at its top left corner.
//
// Treating them as centred, with or without a scale, put dots off the image
// entirely, which is what the docs' wording leads you to.
export function mapPercent(value: number): number {
	return (value / mapSize) * 100;
}

// Anything outside the image means the coordinate system is not what was
// measured here, which is worth showing rather than drawing off screen.
export function onMap(x: number, z: number): boolean {
	return x >= 0 && x <= mapSize && z >= 0 && z <= mapSize;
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
