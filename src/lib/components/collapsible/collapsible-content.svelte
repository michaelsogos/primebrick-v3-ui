<script lang="ts">
	import { Collapsible as CollapsiblePrimitive } from "../../vendor/bits-ui.js";
	import type { ComponentProps } from "svelte";

	let { ...restProps }: ComponentProps<typeof CollapsiblePrimitive.Content> = $props();
</script>

<CollapsiblePrimitive.Content data-slot="collapsible-content" {...restProps} />
