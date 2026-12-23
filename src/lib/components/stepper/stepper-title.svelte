<script lang="ts">
	import { cn } from '../../utils/index.js';
	import type { Snippet } from 'svelte';

	let {
		class: className,
		children
	}: {
		class?: string;
		children: Snippet;
	} = $props();
</script>

<div class={cn('text-sm font-semibold whitespace-nowrap transition-colors duration-200 group-data-[state=inactive]:text-muted-foreground', className)}>
	{@render children()}
</div>
