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

const LAYER_HOST_SELECTOR = ':scope > [data-slot$="-overlay-layer"]';

/**
 * THE canonical overlay-layer discovery contract: walk up the DOM from a
 * probe element mounted inline at the consumer's position; the nearest
 * ancestor owning a direct-child layer host div wins. The DOM is the only
 * surface genuinely shared across bundle boundaries — remote module chunks
 * cannot receive Svelte context from the host, so this walk is the one
 * mechanism that works identically for host sheets, remote sheets and
 * nested owners. Returns undefined outside any layer owner — the caller
 * then keeps the legacy body-portal default.
 */
export function discoverOverlayLayerHost(probe: HTMLElement): HTMLElement | undefined {
	let node = probe.parentElement;
	while (node) {
		const host = node.querySelector(LAYER_HOST_SELECTOR);
		if (host instanceof HTMLElement) return host;
		node = node.parentElement;
	}
	return undefined;
}
