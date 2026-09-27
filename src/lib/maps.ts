export const worldSize = 3121;

export interface MapImage {
	id: string;
	label: string;
	size: number;
	available: boolean;
	scaleX: number;
	offsetX: number;
	scaleZ: number;
	offsetZ: number;
}

export const mapImages: MapImage[] = [
	{
		id: 'sept2026',
		label: 'September 2026 (unofficial)',
		size: 1024,
		available: true,
		scaleX: 1024 / worldSize,
		offsetX: 0,
		scaleZ: 1024 / worldSize,
		offsetZ: 0
	},
	{
		id: 'fall_postals',
		label: 'Postals (outdated)',
		size: 3121,
		available: false,
		scaleX: 1,
		offsetX: 0,
		scaleZ: 1,
		offsetZ: 0
	},
	{
		id: 'fall_blank',
		label: 'Plain (outdated)',
		size: 3121,
		available: false,
		scaleX: 1,
		offsetX: 0,
		scaleZ: 1,
		offsetZ: 0
	},
	{
		id: 'snow_postals',
		label: 'Winter postals (outdated)',
		size: 3121,
		available: false,
		scaleX: 1,
		offsetX: 0,
		scaleZ: 1,
		offsetZ: 0
	},
	{
		id: 'snow_blank',
		label: 'Winter plain (outdated)',
		size: 3121,
		available: false,
		scaleX: 1,
		offsetX: 0,
		scaleZ: 1,
		offsetZ: 0
	}
];

export const defaultMap = mapImages.find((map) => map.available) ?? mapImages[0];

export function mapById(id: string): MapImage {
	return mapImages.find((map) => map.id === id && map.available) ?? defaultMap;
}

export function imagePoint(
	map: MapImage,
	x: number,
	z: number
): { left: number; top: number; inside: boolean } {
	const px = x * map.scaleX + map.offsetX;
	const pz = z * map.scaleZ + map.offsetZ;

	return {
		left: (px / map.size) * 100,
		top: (pz / map.size) * 100,
		inside: px >= 0 && px <= map.size && pz >= 0 && pz <= map.size
	};
}

export function worldPoint(map: MapImage, px: number, pz: number): { x: number; z: number } {
	return { x: (px - map.offsetX) / map.scaleX, z: (pz - map.offsetZ) / map.scaleZ };
}

export function worldRect(map: MapImage): {
	left: number;
	top: number;
	width: number;
	height: number;
} {
	const corner = worldPoint(map, 0, 0);
	return {
		left: (corner.x / worldSize) * 100,
		top: (corner.z / worldSize) * 100,
		width: (map.size / map.scaleX / worldSize) * 100,
		height: (map.size / map.scaleZ / worldSize) * 100
	};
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
