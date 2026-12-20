<script lang="ts">
	import { Collapsible as CollapsiblePrimitive } from "../../vendor/bits-ui.js";
	import type { ComponentProps } from "svelte";

	let { ...restProps }: ComponentProps<typeof CollapsiblePrimitive.Trigger> = $props();
</script>

<CollapsiblePrimitive.Trigger data-slot="collapsible-trigger" {...restProps} />
