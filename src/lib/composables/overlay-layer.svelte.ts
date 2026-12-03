/**
 * Overlay layer ownership — a layer owner (sheet, dialog) provides a host
 * element INSIDE its own stacking context; overlay primitives (popover,
 * dropdown-menu) portal there instead of body, so a float inherits its
 * owner's layer instead of competing at the root z-scale. Root z then
 * orders ONLY layer owners: page floats stay categorically below sheets
 * and dialogs, whatever opens them.
 */
import { getContext, setContext } from 'svelte';

const OVERLAY_LAYER_KEY = Symbol('primebrick-overlay-layer');

export type OverlayLayerState = { host: HTMLElement | undefined };

/** Called by the layer owner once at init — returns the state object whose
 *  `host` the owner binds its layer div to. */
export function provideOverlayLayer(): OverlayLayerState {
	const state = $state<OverlayLayerState>({ host: undefined });
	setContext(OVERLAY_LAYER_KEY, state);
	return state;
}

/** Consumed by overlay primitives — undefined outside any layer owner,
 *  which preserves the legacy body-portal default exactly. */
export function overlayLayerHost(): OverlayLayerState | undefined {
	return getContext(OVERLAY_LAYER_KEY);
}
