<script lang="ts">
	// Vendored from shadcn-svelte-extras tree-view (upstream ieedan/shadcn-svelte-extras,
	// user-ratified candidate P2.2 arch-object-storage) — imports adapted to the
	// primebrick-v3-ui vendor plane. Copy-in ownership by design: the code is ours.
	import { cn } from '../../utils/index.js';
	import type { TreeViewRootProps } from './types.js';

	let { children, class: className }: TreeViewRootProps = $props();
</script>

<div role="tree" class={cn('flex flex-col', className)}>
	{@render children?.()}
</div>
