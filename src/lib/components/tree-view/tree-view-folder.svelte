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
	<Collapsible.Trigger class={cn('flex place-items-center gap-1', className)} {onclick}>
		{#if icon}
			{@render icon({ name, open })}
		{:else if open}
			<FolderOpenIcon class="size-4" />
		{:else}
			<FolderIcon class="size-4" />
		{/if}
		<span>{name}</span>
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
