<script lang="ts">
	// Vendored from shadcn-svelte-extras tree-view — see tree-view.svelte header.
	import * as Collapsible from '../collapsible/index.js';
	import { Folder as FolderIcon, FolderOpen as FolderOpenIcon } from '@primebrick/ui/vendor/lucide';
	import { cn } from '../../utils/index.js';
	import type { TreeViewFolderProps } from './types.js';

	let {
		name,
		open = $bindable(true),
		class: className,
		icon,
		onclick,
		children
	}: TreeViewFolderProps = $props();
</script>

<Collapsible.Root bind:open>
	<!-- primebrick adaptation: when the consumer passes onclick the row is a
	     SELECT-row (the explorer filter-controller) — the Windows-Explorer
	     gesture is select+expand, never collapse-on-click; the child snippet
	     overrides the internal toggle because bits-ui chains consumer-first
	     then toggles unconditionally (force+toggle = permanently closed rows,
	     measured 2026-12-21). Without a consumer onclick the native toggle
	     stays — pure navigation rows keep the primitive's semantics. -->
	<Collapsible.Trigger>
		{#snippet child({ props }: { props: Record<string, unknown> & { onclick?: (e: MouseEvent) => void; onkeydown?: (e: KeyboardEvent) => void } })}
			<button
				{...props}
				class={cn('flex place-items-center gap-1', className)}
				onclick={(e) => {
					if (onclick) {
						open = true;
						onclick(e);
					} else {
						props.onclick?.(e);
					}
				}}
				onkeydown={(e) => {
					if (onclick && (e.key === ' ' || e.key === 'Enter')) {
						e.preventDefault();
						open = true;
						onclick(e as unknown as MouseEvent);
					} else {
						props.onkeydown?.(e);
					}
				}}
			>
				{#if icon}
					{@render icon({ name, open })}
				{:else if open}
					<FolderOpenIcon class="size-4" />
				{:else}
					<FolderIcon class="size-4" />
				{/if}
				<span>{name}</span>
			</button>
		{/snippet}
	</Collapsible.Trigger>
	<Collapsible.Content class="ml-2 border-l">
		<div class="relative flex place-items-start">
			<div class="bg-border mx-2 h-full w-px"></div>
			<div class="flex flex-1 flex-col">
				{@render children?.()}
			</div>
		</div>
	</Collapsible.Content>
</Collapsible.Root>
