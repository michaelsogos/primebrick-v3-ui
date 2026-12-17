<script lang="ts">
	import { Collapsible as CollapsiblePrimitive } from "../../vendor/bits-ui.js";
	import type { ComponentProps } from "svelte";

	let { open = $bindable(false), ...restProps }: ComponentProps<typeof CollapsiblePrimitive.Root> = $props();
</script>

<CollapsiblePrimitive.Root bind:open data-slot="collapsible" {...restProps} />
