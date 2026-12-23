import { describe, expect, it } from 'vitest';
import {
	applyDrag,
	collapsePane,
	createSplitState,
	expandPane,
	parseSizes,
	redistributeVisible,
	serializeSizes,
	type PaneSpec,
} from '../src/lib/components/split-pane/split-pane-logic.js';

/**
 * End-user contract of the split-pane primitive (logic level):
 *  - the user sees panes sized in proportion, always summing to the full width
 *  - dragging the divider resizes the two adjacent panes — never the others
 *  - resize honors per-pane min/max: the drag STOPS at the limit, never crosses it
 *  - collapsing a pane hides it; expanding restores its previous size
 *  - at least one pane stays visible — the UI can never blank the surface
 *  - sizes survive a reload roundtrip; corrupt storage falls back to null (caller uses defaults)
 */

const SPECS: PaneSpec[] = [
	{ min: 15, max: 45 },
	{ min: 30, max: 85 },
];

describe('createSplitState', () => {
	it('keeps sizes that already sum to 100', () => {
		const s = createSplitState([30, 70]);
		expect(s.sizes).toEqual([30, 70]);
		expect(s.collapsed).toEqual([false, false]);
	});

	it('normalizes proportional sizes that deviate from 100', () => {
		const s = createSplitState([1, 3]);
		expect(s.sizes[0]).toBeCloseTo(25);
		expect(s.sizes[1]).toBeCloseTo(75);
	});

	it('rejects negative sizes', () => {
		expect(() => createSplitState([120, -20])).toThrow();
	});
});

describe('applyDrag — the user drags the divider', () => {
	it('positive delta grows the left/top pane and shrinks its neighbor by the same amount', () => {
		const s = createSplitState([30, 70]);
		const next = applyDrag(s, 0, 5, SPECS);
		expect(next.sizes[0]).toBeCloseTo(35);
		expect(next.sizes[1]).toBeCloseTo(65);
	});

	it('negative delta shrinks the left/top pane symmetrically', () => {
		const s = createSplitState([30, 70]);
		const next = applyDrag(s, 0, -10, SPECS);
		expect(next.sizes[0]).toBeCloseTo(20);
		expect(next.sizes[1]).toBeCloseTo(80);
	});

	it('clamps at the max of the growing pane — the drag stops at the limit', () => {
		const s = createSplitState([40, 60]);
		const next = applyDrag(s, 0, 50, SPECS); // user drags way past the limit
		expect(next.sizes[0]).toBeCloseTo(45); // pane 0 max
		expect(next.sizes[1]).toBeCloseTo(55);
	});

	it('clamps at the min of the shrinking pane — the neighbor cannot be crushed below its floor', () => {
		const s = createSplitState([30, 70]);
		const next = applyDrag(s, 0, 50, SPECS); // pane 0 max 45, but also pane 1 min 30
		expect(next.sizes[0]).toBeLessThanOrEqual(45);
		expect(next.sizes[1]).toBeGreaterThanOrEqual(30);
		expect(next.sizes[0] + next.sizes[1]).toBeCloseTo(100);
	});

	it('clamps at the min of the left pane when dragging backwards', () => {
		const s = createSplitState([30, 70]);
		const next = applyDrag(s, 0, -50, SPECS);
		expect(next.sizes[0]).toBeCloseTo(15); // pane 0 min
		expect(next.sizes[1]).toBeCloseTo(85);
	});

	it('never touches panes beyond the dragged pair', () => {
		const s = createSplitState([20, 50, 30]);
		const three: PaneSpec[] = [{ min: 10, max: 40 }, { min: 20, max: 70 }, { min: 10, max: 60 }];
		const next = applyDrag(s, 0, 5, three);
		expect(next.sizes[2]).toBeCloseTo(30); // untouched
		expect(next.sizes[0]).toBeCloseTo(25);
		expect(next.sizes[1]).toBeCloseTo(45);
	});

	it('is a no-op when either adjacent pane is collapsed', () => {
		let s = createSplitState([30, 70]);
		s = collapsePane(s, 0, SPECS);
		const next = applyDrag(s, 0, 5, SPECS);
		expect(next).toEqual(s);
	});
});

describe('collapsePane / expandPane — hide and restore', () => {
	it('collapse sets the pane to zero and the visible pane takes the whole width', () => {
		const s = createSplitState([30, 70]);
		const next = collapsePane(s, 0, SPECS);
		expect(next.collapsed[0]).toBe(true);
		expect(next.sizes[0]).toBe(0);
		expect(next.sizes[1]).toBeCloseTo(100);
	});

	it('expand restores the exact previous size', () => {
		let s = createSplitState([30, 70]);
		s = collapsePane(s, 0, SPECS);
		const next = expandPane(s, 0, SPECS);
		expect(next.collapsed[0]).toBe(false);
		expect(next.sizes[0]).toBeCloseTo(30);
		expect(next.sizes[1]).toBeCloseTo(70);
	});

	it('expand after intermediate drags still respects constraints', () => {
		let s = createSplitState([30, 70]);
		s = collapsePane(s, 0, SPECS);
		const next = expandPane(s, 0, SPECS);
		expect(next.sizes[0]).toBeGreaterThanOrEqual(SPECS[0]!.min);
		expect(next.sizes[0]).toBeLessThanOrEqual(SPECS[0]!.max);
	});

	it('refuses to collapse the last visible pane — the surface never blanks', () => {
		let s = createSplitState([30, 70]);
		s = collapsePane(s, 0, SPECS);
		const next = collapsePane(s, 1, SPECS); // pane 1 is the only visible one
		expect(next).toEqual(s); // no-op
		expect(next.collapsed[1]).toBe(false);
	});

	it('collapsing an already-collapsed pane is a no-op', () => {
		let s = createSplitState([30, 70]);
		s = collapsePane(s, 0, SPECS);
		const again = collapsePane(s, 0, SPECS);
		expect(again).toEqual(s);
	});
});

describe('redistributeVisible', () => {
	it('normalizes visible panes to fill 100% proportionally', () => {
		const out = redistributeVisible([20, 40, 0], [false, false, true]);
		expect(out[0]).toBeCloseTo(33.333, 1);
		expect(out[1]).toBeCloseTo(66.666, 1);
		expect(out[2]).toBe(0);
	});
});

describe('persistence roundtrip', () => {
	it('serializeSizes → parseSizes restores identical sizes', () => {
		const s = createSplitState([27.5, 72.5]);
		const parsed = parseSizes(serializeSizes(s), 2);
		expect(parsed).not.toBeNull();
		expect(parsed![0]).toBeCloseTo(27.5);
		expect(parsed![1]).toBeCloseTo(72.5);
	});

	it('corrupt JSON parses to null — the caller falls back to defaults', () => {
		expect(parseSizes('{broken json', 2)).toBeNull();
		expect(parseSizes('not even json', 2)).toBeNull();
	});

	it('wrong pane count parses to null — stale storage from another layout never applies', () => {
		const s = createSplitState([30, 70]);
		expect(parseSizes(serializeSizes(s), 3)).toBeNull();
	});

	it('garbage values parse to null', () => {
		expect(parseSizes('["a","b"]', 2)).toBeNull();
		expect(parseSizes('[-10, 110]', 2)).toBeNull();
	});
});
