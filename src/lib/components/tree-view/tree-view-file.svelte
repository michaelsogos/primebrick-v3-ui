<script lang="ts">
	// Vendored from shadcn-svelte-extras tree-view — see tree-view.svelte header.
	import { File as FileIcon } from '@primebrick/ui/vendor/lucide';
	import { cn } from '../../utils/index.js';
	import type { TreeViewFileProps } from './types.js';

	let { name, icon, type = 'button', class: className, ...rest }: TreeViewFileProps = $props();
</script>

<button {type} class={cn('flex place-items-center gap-1 pl-[3px]', className)} {...rest}>
	{#if icon}
		{@render icon({ name })}
	{:else}
		<FileIcon class="size-4" />
	{/if}
	<span>{name}</span>
</button>
