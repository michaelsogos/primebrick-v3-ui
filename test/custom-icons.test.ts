import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
	CUSTOM_ICONS,
	FOLDER_BOX_NODES,
	TABLE_DICTIONARY_NODES,
	TABLES_DICTIONARY_NODES,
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
	it('keeps the maintainer ALT-1 path set geometry-exact (user-ratified 2026-12-09 — circular restore arrow emerging from the trash bin)', () => {
		expect(TRASH_ARROW_UP_NODES).toEqual([
			['path', { d: 'M11 12v4h4' }],
			['path', { d: 'M12 20a5 5 0 0 0 9-3 4.5 4.5 0 0 0-4.5-4.5 4.82 4.82 0 0 0-3.41 1.41L11 16' }],
			['path', { d: 'M19 6v3' }],
			['path', { d: 'M3 6h18' }],
			['path', { d: 'M5 6v14a2 2 0 0 0 2 2h1.5' }],
			['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }],
		]);
	});

	it('keeps maintainer decimals intentional within upstream three-decimal precision', () => {
		const numbers = [...pathNumbers(TRASH_ARROW_UP_NODES)];
		expect(numbers.map((n) => Math.abs(n))).toEqual(expect.arrayContaining([4.5, 4.82, 1.41, 3.41]));
		for (const n of numbers) {
			expect(Number.isInteger(n * 1000), `coordinate ${n} exceeds three-decimal upstream precision`).toBe(true);
		}
	});
});

describe('table-dictionary authored geometry', () => {
	it('keeps the maintainer studio-proposal path set verbatim (user-ratified 2026-12-09 — divider decisively left at x9, distinct from plain-table x12)', () => {
		expect(TABLE_DICTIONARY_NODES).toEqual([
			['path', { d: 'M9 3v18' }],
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
	it('keeps the re-derived plural path set verbatim (15×15 dict table x7/y2, divider x12 = exact 1/3 scale of the x9/18u singular — integer by construction, files-style rear silhouette)', () => {
		expect(TABLES_DICTIONARY_NODES).toEqual([
			['path', { d: 'M12 2v15' }],
			['rect', { width: 15, height: 15, x: 7, y: 2, rx: 2 }],
			['path', { d: 'M7 7h15' }],
			['path', { d: 'M7 12h15' }],
			['path', { d: 'M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 1.732-1' }],
		]);
	});

	it('keeps every coordinate on the half-unit grid except the canonical upstream occlusion arc constant', () => {
		const numbers = [...pathNumbers(TABLES_DICTIONARY_NODES)];
		expect(numbers.filter((n) => n === 1.732)).toHaveLength(1);
		for (const n of numbers.filter((n) => n !== 1.732)) {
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

describe('folder-box authored geometry', () => {
	it('keeps the approved BR100S path set verbatim (folder-clock interruption + scan/file cube translated +5,+4.5)', () => {
		expect(FOLDER_BOX_NODES).toEqual([
			['path', { d: 'M7 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2' }],
			['path', { d: 'M12.264 13.752 17 16.5l4.737-2.748' }],
			['path', { d: 'M12.995 13.014a2 2 0 0 0-.995 1.73v3.516a2 2 0 0 0 .996 1.73l3 1.74a2 2 0 0 0 2.008 0l3-1.74A2 2 0 0 0 22 18.26v-3.517a2 2 0 0 0-.995-1.73l-3-1.742a2 2 0 0 0-1.892-.064z' }],
			['path', { d: 'M17 16.5V22' }],
		]);
	});

	it('keeps every coordinate within upstream three-decimal precision — donor decimals are intentional established geometry', () => {
		for (const n of pathNumbers(FOLDER_BOX_NODES)) {
			expect(Number.isInteger(n * 1000), `coordinate ${n} exceeds three-decimal upstream precision`).toBe(true);
		}
	});
});
