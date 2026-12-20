<script lang="ts">
	import { cn } from "../../utils/index.js";
	import { Popover as PopoverPrimitive } from '../../vendor/bits-ui.js';
	import { discoverOverlayLayerHost } from '../../composables/overlay-layer.svelte.js';

	let {
		ref = $bindable(null),
		sideOffset = 4,
		class: className,
		align = "center",
		/** Escape hatch: render in-flow instead of portaling to body.
		 *  Default is Portal — without it, popover content inside a
		 *  scrollable container (sheet panels, cards) expands the scroll
		 *  region and shifts the anchor's layout. */
		portal = true,
		portalProps,
		...restProps
	}: PopoverPrimitive.ContentProps & {
		portal?: boolean;
		portalProps?: PopoverPrimitive.PortalProps;
	} = $props();

	/** Layer-relative portaling: inside a layer owner (sheet/dialog) the
	 *  content portals into the owner's stacking context — the owner's layer
	 *  decides, never the root z-scale. Discovery walks the DOM from the
	 *  inline probe below — the one contract that crosses bundle boundaries
	 *  (remote sheets cannot receive host Svelte context). An explicit
	 *  consumer `portalProps.to` always wins; outside any owner the body
	 *  default is byte-identical. */
	let probeEl = $state<HTMLElement>();
	let layerHost = $state<HTMLElement | null | undefined>(undefined);

	$effect(() => {
		if (probeEl) layerHost = discoverOverlayLayerHost(probeEl) ?? null;
	});

	const portalTarget = $derived(portalProps?.to ?? layerHost ?? undefined);
</script>

<span bind:this={probeEl} style="display:contents" data-slot="popover-layer-probe"></span>

{#snippet content()}
	<PopoverPrimitive.Content
		bind:ref
		data-slot="popover-content"
		{sideOffset}
		{align}
		class={cn(
			"bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-end-2 data-[side=right]:slide-in-from-start-2 data-[side=top]:slide-in-from-bottom-2 z-120 min-w-32 origin-(--bits-popover-transform-origin) overflow-hidden rounded-md border p-4 shadow-primary-gradient outline-hidden",
			className
		)}
		{...restProps}
	/>
{/snippet}

{#if layerHost !== undefined}
	{#if portal}
		<PopoverPrimitive.Portal {...portalProps} to={portalTarget}>
			{@render content()}
		</PopoverPrimitive.Portal>
	{:else}
		{@render content()}
	{/if}
{/if}
