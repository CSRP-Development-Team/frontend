const minimumDigits = 16;

function skipString(text: string, start: number): number {
	let index = start + 1;

	while (index < text.length) {
		const char = text[index];
		if (char === '\\') {
			index += 2;
			continue;
		}
		if (char === '"') return index + 1;
		index++;
	}

	return index;
}

/**
 * Quotes integer literals that JSON.parse would round, so Discord snowflakes survive
 * as exact strings. Everything else is left untouched, including floats and small
 * integers like colours, positions and durations.
 */
function quoteLargeIntegers(text: string): string {
	let out = '';
	let copied = 0;
	let index = 0;

	while (index < text.length) {
		const char = text[index];

		if (char === '"') {
			index = skipString(text, index);
			continue;
		}

		if (char !== '-' && (char < '0' || char > '9')) {
			index++;
			continue;
		}

		const start = index;
		let end = char === '-' ? index + 1 : index;
		while (end < text.length && text[end] >= '0' && text[end] <= '9') end++;

		const next = text[end];
		const raw = text.slice(start, end);
		const digits = end - (char === '-' ? start + 1 : start);

		if (next !== '.' && next !== 'e' && next !== 'E' && digits >= minimumDigits) {
			if (String(Number(raw)) !== raw) {
				out += `${text.slice(copied, start)}"${raw}"`;
				copied = end;
			}
		}

		index = end;
	}

	return copied === 0 ? text : out + text.slice(copied);
}

export function parseJson(text: string): unknown {
	return JSON.parse(quoteLargeIntegers(text));
}

export async function readJson(response: Response): Promise<unknown> {
	return parseJson(await response.text());
}
