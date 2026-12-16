<script lang="ts">
	import { AspectRatio as AspectRatioPrimitive } from "../../vendor/bits-ui.js";

	let { ref = $bindable(null), ...restProps }: AspectRatioPrimitive.RootProps = $props();
</script>

<AspectRatioPrimitive.Root bind:ref data-slot="aspect-ratio" {...restProps} />
