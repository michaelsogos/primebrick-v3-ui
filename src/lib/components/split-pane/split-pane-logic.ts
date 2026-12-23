/**
 * split-pane-logic — the pure behavioral core of the split-pane primitive.
 *
 * Everything the user perceives as layout behavior lives here as pure
 * functions (resizing, clamping, collapse/restore, persistence validation);
 * the Svelte components are thin DOM shells over this algebra. Sizes are
 * percentages of the pane group along the group direction, always summing
 * to 100 across the panes (collapsed panes sit at 0).
 *
 * Invariants enforced here, never by the DOM:
 *  - a drag moves ONLY the two panes adjacent to the handle
 *  - neither pane ever crosses its min/max — the drag stops at the limit
 *  - collapse/expand redistribute proportionally across the visible panes
 *  - the last visible pane can never collapse — the surface never blanks
 */

import { extJsonStringify, extJsonParse } from '@primebrick/core';

export interface PaneSpec {
	/** smallest size the pane may reach by dragging, percent of group (0-100) */
	min: number;
	/** largest size the pane may reach by dragging, percent of group (0-100) */
	max: number;
}

export interface SplitPaneState {
	/** current sizes in percent — length = pane count, visible sizes sum to 100 */
	sizes: number[];
	/** collapse flag per pane */
	collapsed: boolean[];
	/** last visible size per pane — written at collapse, read at expand */
	restore: (number | null)[];
}

const EPSILON = 1e-9;

function sum(values: number[]): number {
	return values.reduce((acc, v) => acc + v, 0);
}

/** Create the initial state. Proportional input is normalized so sizes
 *  always sum to exactly 100; negative input is rejected. */
export function createSplitState(sizes: number[]): SplitPaneState {
	if (sizes.length < 2) throw new Error('split-pane: at least two panes are required');
	if (sizes.some((v) => v < 0 || !Number.isFinite(v))) {
		throw new Error('split-pane: sizes must be finite non-negative numbers');
	}
	const total = sum(sizes);
	if (total <= EPSILON) throw new Error('split-pane: sizes must not all be zero');
	const scale = 100 / total;
	return {
		sizes: sizes.map((v) => v * scale),
		collapsed: sizes.map(() => false),
		restore: sizes.map(() => null),
	};
}

/** Resize the pair adjacent to `handleIndex` by `deltaPercent` (positive grows
 *  the pane before the handle). Only the pair moves; both honor their spec
 *  clamps — the effective movement is the most restrictive one. A handle
 *  touching a collapsed pane is inert. */
export function applyDrag(
	state: SplitPaneState,
	handleIndex: number,
	deltaPercent: number,
	specs: PaneSpec[],
): SplitPaneState {
	const i = handleIndex;
	const j = handleIndex + 1;
	if (i < 0 || j >= state.sizes.length) return state;
	if (state.collapsed[i] || state.collapsed[j]) return state;
	const specI = specs[i];
	const specJ = specs[j];
	if (!specI || !specJ) return state;

	let allowed = deltaPercent;
	if (deltaPercent > 0) {
		allowed = Math.min(deltaPercent, specI.max - state.sizes[i]!, state.sizes[j]! - specJ.min);
	} else {
		allowed = Math.max(deltaPercent, specI.min - state.sizes[i]!, state.sizes[j]! - specJ.max);
	}
	if (Math.abs(allowed) < EPSILON) return state;

	const sizes = [...state.sizes];
	sizes[i] = sizes[i]! + allowed;
	sizes[j] = sizes[j]! - allowed;
	return { ...state, sizes };
}

/** Normalize the visible panes so they fill 100% proportionally — collapsed
 *  panes stay pinned at 0. Pure utility used by collapse/expand and by the
 *  component when the group itself reconfigures. */
export function redistributeVisible(sizes: number[], collapsed: boolean[]): number[] {
	const visibleSum = sum(sizes.filter((_, idx) => !collapsed[idx]));
	if (visibleSum <= EPSILON) return [...sizes];
	const scale = 100 / visibleSum;
	return sizes.map((v, idx) => (collapsed[idx] ? 0 : v * scale));
}

/** Collapse a pane: its size goes to 0 (stored in `restore` for expand) and
 *  the visible panes absorb the space proportionally. Collapsing the last
 *  visible pane or an already-collapsed pane is a no-op. */
export function collapsePane(state: SplitPaneState, index: number, _specs: PaneSpec[]): SplitPaneState {
	if (index < 0 || index >= state.sizes.length) return state;
	if (state.collapsed[index]) return state;
	const visibleCount = state.collapsed.filter((c) => !c).length;
	if (visibleCount <= 1) return state; // the surface never blanks

	const sizes = [...state.sizes];
	const collapsed = [...state.collapsed];
	const restore = [...state.restore];
	restore[index] = sizes[index]!;
	collapsed[index] = true;
	sizes[index] = 0;
	return { sizes: redistributeVisible(sizes, collapsed), collapsed, restore };
}

/** Expand a collapsed pane: it returns to the size it had at collapse time
 *  (clamped into its spec), the other visible panes shrink proportionally.
 *  Expanding a visible pane is a no-op. */
export function expandPane(state: SplitPaneState, index: number, specs: PaneSpec[]): SplitPaneState {
	if (index < 0 || index >= state.sizes.length) return state;
	if (!state.collapsed[index]) return state;

	const spec = specs[index];
	const visibleCount = state.collapsed.filter((c) => !c).length;
	const evenShare = 100 / (visibleCount + 1);
	let target = state.restore[index] ?? evenShare;
	if (spec) target = Math.min(spec.max, Math.max(spec.min, target));

	const collapsed = [...state.collapsed];
	const restore = [...state.restore];
	collapsed[index] = false;
	restore[index] = null;

	// Free `target` space: shrink the other visible panes proportionally.
	const shrinkFactor = (100 - target) / 100;
	const sizes = state.sizes.map((v, idx) => {
		if (idx === index) return target;
		if (collapsed[idx]) return 0;
		return v * shrinkFactor;
	});
	return { sizes, collapsed, restore };
}

/** Serialize only the sizes vector — collapse/restore are transient session
 *  state, not a user preference worth persisting. */
export function serializeSizes(state: SplitPaneState): string {
	return extJsonStringify(state.sizes);
}

/** Parse a persisted sizes vector with full validation: corrupt JSON, wrong
 *  pane count, non-numeric or negative entries, or a sum far from 100 all
 *  parse to null — stale or hostile storage never applies. */
export function parseSizes(json: string, paneCount: number): number[] | null {
	let raw: unknown;
	try {
		raw = extJsonParse(json);
	} catch {
		return null;
	}
	if (!Array.isArray(raw) || raw.length !== paneCount) return null;
	// ext-json revives integer-valued numbers as bigint — layout percentages
	// are small finite floats by domain, so the numeric conversion is lossless.
	if (!raw.every((v) => (typeof v === 'number' && Number.isFinite(v)) || typeof v === 'bigint')) return null;
	const sizes = (raw as (number | bigint)[]).map((v) => Number(v));
	if (sizes.some((v) => v < 0)) return null;
	const total = sum(sizes);
	if (total < 99 || total > 101) return null;
	return sizes;
}
