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

<div class={cn('text-xs text-muted-foreground whitespace-nowrap', className)}>
	{@render children()}
</div>
