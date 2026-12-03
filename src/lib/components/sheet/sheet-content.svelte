<script lang="ts" module>
	import { tv, type VariantProps } from '../../vendor/tailwind-variants.js';
	export const sheetVariants = tv({
		base: "bg-background data-[state=open]:animate-in data-[state=closed]:animate-out fixed z-130 gap-4 p-6 transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500",
		variants: {
			side: {
				top: "data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 border-b",
				bottom: "data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 border-t",
				left: "data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm",
				right: "data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm",
			},
		},
		defaultVariants: {
			side: "right",
		},
	});

	export type Side = VariantProps<typeof sheetVariants>["side"];
</script>

<script lang="ts">
	import { Dialog as SheetPrimitive, type WithoutChildrenOrChild } from '../../vendor/bits-ui.js';
	import { X } from '../../vendor/lucide.js';
	import type { Snippet } from "svelte";
	import SheetOverlay from "./sheet-overlay.svelte";
	import { cn } from "../../utils/index.js";
	import { getT } from "../../bridges.js";
	import { provideOverlayLayer } from "../../composables/overlay-layer.svelte.js";

	const t = getT();

	let {
		ref = $bindable(null),
		class: className,
		side = "right",
		showClose = true,
		modal = true,
		portalProps,
		children,
		...restProps
	}: WithoutChildrenOrChild<SheetPrimitive.ContentProps> & {
		portalProps?: SheetPrimitive.PortalProps;
		side?: Side;
		/** When false, hide the default X control (custom header chrome may provide its own). */
		showClose?: boolean;
		/** When false, the sheet will not have a modal overlay (defaults true). */
		modal?: boolean;
		children: Snippet;
	} = $props();

	const overlayLayer = provideOverlayLayer();
</script>

<SheetPrimitive.Portal {...portalProps}>
	{#if modal}
		<SheetOverlay />
	{/if}
	<SheetPrimitive.Content bind:ref class={cn(sheetVariants({ side }), className)} {...restProps}>
		<div bind:this={overlayLayer.host} data-slot="sheet-overlay-layer"></div>
		{@render children?.()}
		{#if showClose}
			<SheetPrimitive.Close
				class="ring-offset-background focus:ring-ring data-[state=open]:bg-secondary absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-hidden focus:ring-2 focus:ring-offset-2 disabled:pointer-events-none"
			>
				<X class="size-4" />
				<span class="sr-only">{$t('app.common.close')}</span>
			</SheetPrimitive.Close>
		{/if}
	</SheetPrimitive.Content>
</SheetPrimitive.Portal>
