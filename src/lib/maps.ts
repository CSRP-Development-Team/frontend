export const mapSize = 3121;

// 0,0 is the centre of the official map image, so a coordinate is an offset
// from its middle: PixelX = 1560.5 + LocationX.
export const mapOrigin = mapSize / 2;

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
