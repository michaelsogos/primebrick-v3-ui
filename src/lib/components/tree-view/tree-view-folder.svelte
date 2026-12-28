<script lang="ts">
	// Vendored from shadcn-svelte-extras tree-view — see tree-view.svelte header.
	// primebrick adaptations (copy-in ownership by design):
	//  - CHEVRON carries the open/closed state (Windows-Explorer chrome, user-
	//    ratified 2026-12-23): no vertical guide lines anywhere, the folder
	//    glyph stays static — chevron-right rotated 90° when open
	//  - round-6 semantics: the toggle lives on the WHOLE row — chevron glyph
	//    included, it is pure decoration inside the row button, never a
	//    stopPropagation carve-out (svelte delegation voids it anyway —
	//    measured 2026-12-23). Every click toggles expansion exactly once AND
	//    fires the consumer select/filter — no exceptions
	//  - no border-l / w-px guide lines in the content — hierarchy reads
	//    through indentation alone (compressed pl-3 per level)
	//  - bigger icons (size-5 = 20px default, user ratification "icons were
	//    exaggeratedly small"), truncating names with native tooltip
	import * as Collapsible from '../collapsible/index.js';
	import { Folder as FolderIcon, FolderOpen as FolderOpenIcon, ChevronRight } from '../../vendor/lucide.js';
	import { cn } from '../../utils/index.js';
	import type { TreeViewFolderProps } from './types.js';

	let {
		name,
		open = $bindable(true),
		class: className,
		icon,
		onclick,
		selected = false,
		children
	}: TreeViewFolderProps = $props();

	// the chevron emphasis — selected AND open rows carry it in foreground
	// with a bolder stroke, exactly like the selected text (user ratification);
	// every other state stays muted chrome
	const chevronClass = $derived(
		selected && open
			? 'size-4 shrink-0 text-foreground stroke-[2.5] transition-transform rotate-90'
			: cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-90'),
	);
</script>

<Collapsible.Root bind:open>
	<!-- when the consumer passes onclick the row is a SELECT-row (the explorer
	     filter-controller) — the Windows-Explorer gesture is select+expand,
	     never collapse-on-click; the child snippet overrides the internal
	     toggle because bits-ui chains consumer-first then toggles
	     unconditionally (force+toggle = permanently closed rows, measured
	     2026-12-21). Without a consumer onclick the native toggle stays —
	     pure navigation rows keep the primitive's semantics. -->
	<Collapsible.Trigger>
		{#snippet child({ props }: { props: Record<string, unknown> & { onclick?: (e: MouseEvent) => void; onkeydown?: (e: KeyboardEvent) => void } })}
			<button
				{...props}
				title={name}
				class={cn('flex min-w-0 place-items-center gap-1', className)}
				onclick={(e) => {
					// round-6 ratification: the toggle lives on the WHOLE item —
					// the native collapsible gesture fires first (open<->closed,
					// collapse included), then the consumer select/filter fires
					// at EVERY click, even the collapsing one. The native toggle
					// exists ONLY when the node carries expandable content: a
					// leaf row never flips aria-expanded or the folder glyph
					// over an empty content region — the same no-fake-affordance
					// contract as the chevron
					if (children) props.onclick?.(e);
					onclick?.(e);
				}}
				onkeydown={(e) => {
					if (onclick && (e.key === ' ' || e.key === 'Enter')) {
						e.preventDefault();
						if (children) open = !open;
						onclick(e as unknown as MouseEvent);
					} else {
						props.onkeydown?.(e);
					}
				}}
			>
				{#if children}
					<!-- the chevron exists ONLY when the node carries expandable
					     content — a leaf folder never fakes affordance (Windows
					     semantics, round-6). It is pure decoration: the row button
					     owns the single toggle+filter gesture, pointer and keyboard. -->
					<ChevronRight class={chevronClass} />
				{:else}
					<!-- alignment contract (round-7, user verbatim): a leaf row
					     RESERVES the chevron slot — an invisible spacer with the
					     exact chevron box (size-4 shrink-0 inside the same gap-1
					     flex) — so names align at equal depth regardless of the
					     chevron. Never a visible glyph: no fake affordance stands. -->
					<span class="size-4 shrink-0" aria-hidden="true"></span>
				{/if}
				{#if icon}
					{@render icon({ name, open })}
				{:else if open}
					<!-- filled colored folders (user verbatim 2026-12-28: stroke-only
					     is illegible — "farle con il fill"): solid amber body, darker
					     amber edge — the file-manager folder grammar, never monochrome.
					     Tailwind fill-/stroke- classes beat the lucide presentation
					     attributes (CSS wins over fill="none" stroke="currentColor"). -->
					<FolderOpenIcon class="size-5 shrink-0 fill-amber-400 stroke-amber-600" />
				{:else}
					<FolderIcon class="size-5 shrink-0 fill-amber-400 stroke-amber-600" />
				{/if}
				<span class="truncate">{name}</span>
			</button>
		{/snippet}
	</Collapsible.Trigger>
	<Collapsible.Content class="pl-3">
		<div class="flex flex-1 flex-col">
			{@render children?.()}
		</div>
	</Collapsible.Content>
</Collapsible.Root>
