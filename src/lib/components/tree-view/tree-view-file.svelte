<script lang="ts">
	// Vendored from shadcn-svelte-extras tree-view — see tree-view.svelte header.
	// primebrick adaptations: bigger icon (size-5), truncating name with
	// native tooltip — see tree-view-folder.svelte header for the doctrine.
	import { File as FileIcon } from '../../vendor/lucide.js';
	import { cn } from '../../utils/index.js';
	import type { TreeViewFileProps } from './types.js';

	let { name, icon, type = 'button', class: className, ...rest }: TreeViewFileProps = $props();
</script>

<button {type} title={name} class={cn('flex min-w-0 place-items-center gap-1 pl-[3px]', className)} {...rest}>
	{#if icon}
		{@render icon({ name })}
	{:else}
		<FileIcon class="size-5 shrink-0" />
	{/if}
	<span class="truncate">{name}</span>
</button>
