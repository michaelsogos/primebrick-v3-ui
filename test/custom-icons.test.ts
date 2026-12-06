import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
	CUSTOM_ICONS,
	TABLE_DICTIONARY_NODES,
	TABLES_DICTIONARY_NODES,
	LIST_DICTIONARY_NODES,
	SEQUENCE_NUMERIC_RIGHT_NODES,
	TRASH_ARROW_UP_NODES,
	type CustomIconNode,
} from '../src/lib/icons/custom-icons.js';

const LUCIDE_ICON_NAMES = new Set(
	readdirSync(
		fileURLToPath(new URL('../node_modules/@lucide/svelte/dist/icons', import.meta.url)),
	)
		.filter((f) => f.endsWith('.svelte'))
		.map((f) => f.replace(/\.svelte$/, '')),
);

/** Lucide shape rule: every authored coordinate stays on the integer grid
 *  (no subpixel drift — the glyphs must remain contribution-ready). */
function* pathNumbers(nodes: CustomIconNode): Generator<number> {
	for (const [, attrs] of nodes) {
		for (const value of Object.values(attrs)) {
			for (const m of String(value).matchAll(/-?\d+\.?\d*/g)) yield Number(m[0]);
		}
	}
}

describe('CUSTOM_ICONS registry', () => {
	it('every key resolves to a non-empty node list', () => {
		for (const [name, nodes] of Object.entries(CUSTOM_ICONS)) {
			expect(nodes, `custom icon "${name}" is undefined`).toBeDefined();
			expect(nodes!.length, `custom icon "${name}" has no nodes`).toBeGreaterThan(0);
		}
	});

	it('never collides with a lucide icon name — the glob would shadow it', () => {
		for (const name of Object.keys(CUSTOM_ICONS)) {
			expect(LUCIDE_ICON_NAMES.has(name), `"${name}" now exists in @lucide/svelte — drop the custom glyph and let the glob resolve upstream`).toBe(false);
		}
	});
});

describe('trash-arrow-up authored geometry', () => {
	it('keeps the approved path set verbatim (trash minus inner verticals, 8u baseline gap, canonical up-arrow)', () => {
		expect(TRASH_ARROW_UP_NODES).toEqual([
			['path', { d: 'M3 6h18' }],
			['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }],
			['path', { d: 'M5 6v14a2 2 0 0 0 2 2h1' }],
			['path', { d: 'M19 6v14a2 2 0 0 1-2 2h-1' }],
			['path', { d: 'm9 15 3-3 3 3' }],
			['path', { d: 'M12 12v10' }],
		]);
	});

	it('keeps every coordinate on the integer grid', () => {
		for (const n of pathNumbers(TRASH_ARROW_UP_NODES)) {
			expect(Number.isInteger(n), `non-integer coordinate ${n}`).toBe(true);
		}
	});
});

describe('table-dictionary authored geometry', () => {
	it('keeps the approved path set verbatim (table construction, integer column split at x=11 → 8u/10u)', () => {
		expect(TABLE_DICTIONARY_NODES).toEqual([
			['path', { d: 'M11 3v18' }],
			['rect', { width: 18, height: 18, x: 3, y: 3, rx: 2 }],
			['path', { d: 'M3 9h18' }],
			['path', { d: 'M3 15h18' }],
		]);
	});

	it('keeps every coordinate on the half-unit grid — .5 is upstream-conformant', () => {
		for (const n of pathNumbers(TABLE_DICTIONARY_NODES)) {
			expect(Number.isInteger(n * 2), `sub-half-pixel coordinate ${n}`).toBe(true);
		}
	});
});

describe('tables-dictionary authored geometry', () => {
	it('keeps the approved plural path set verbatim (15×15 T11-scaled dict table x7/y2 + files-style rear silhouette)', () => {
		expect(TABLES_DICTIONARY_NODES).toEqual([
			['path', { d: 'M13.667 2v15' }],
			['rect', { width: 15, height: 15, x: 7, y: 2, rx: 2 }],
			['path', { d: 'M7 7h15' }],
			['path', { d: 'M7 12h15' }],
			['path', { d: 'M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 1.732-1' }],
		]);
	});

	it('keeps every coordinate on the half-unit grid except the canonical upstream occlusion arc constant', () => {
		const numbers = [...pathNumbers(TABLES_DICTIONARY_NODES)];
		expect(numbers.filter((n) => n === 13.667)).toHaveLength(1);
		expect(numbers.filter((n) => n === 1.732)).toHaveLength(1);
		for (const n of numbers.filter((n) => n !== 13.667 && n !== 1.732)) {
			expect(Number.isInteger(n), `non-integer coordinate ${n}`).toBe(true);
		}
	});
});

describe('list-dictionary authored geometry', () => {
	it('keeps the approved path set verbatim (3 detached h=4 rows y=2/10/18, code x2w6 + label x12w10 per row)', () => {
		expect(LIST_DICTIONARY_NODES).toEqual([
			['rect', { x: 2, y: 2, width: 6, height: 4, rx: 1 }],
			['rect', { x: 12, y: 2, width: 10, height: 4, rx: 1 }],
			['rect', { x: 2, y: 10, width: 6, height: 4, rx: 1 }],
			['rect', { x: 12, y: 10, width: 10, height: 4, rx: 1 }],
			['rect', { x: 2, y: 18, width: 6, height: 4, rx: 1 }],
			['rect', { x: 12, y: 18, width: 10, height: 4, rx: 1 }],
		]);
	});

	it('keeps every coordinate on the integer grid', () => {
		for (const n of pathNumbers(LIST_DICTIONARY_NODES)) {
			expect(Number.isInteger(n), `non-integer coordinate ${n}`).toBe(true);
		}
	});
});

describe('sequence-numeric-right authored geometry', () => {
	it('keeps the approved path set verbatim ("1 › N" sequence + layout-arrow-right arrow)', () => {
		expect(SEQUENCE_NUMERIC_RIGHT_NODES).toEqual([
			['path', { d: 'M3.5 6.5 5 5v5' }],
			['path', { d: 'M9.5 10 12 7.5 9.5 5' }],
			['path', { d: 'M16 10V5l4.5 5V5' }],
			['path', { d: 'M3 18h18' }],
			['path', { d: 'm18 21 3-3-3-3' }],
		]);
	});

	it('keeps every coordinate on the half-unit grid — .5 is upstream-conformant', () => {
		for (const n of pathNumbers(SEQUENCE_NUMERIC_RIGHT_NODES)) {
			expect(Number.isInteger(n * 2), `sub-half-pixel coordinate ${n}`).toBe(true);
		}
	});
});
