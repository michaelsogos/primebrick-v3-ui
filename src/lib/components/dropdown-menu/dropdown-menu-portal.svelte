<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from "../../vendor/bits-ui.js";

	let { ...restProps }: DropdownMenuPrimitive.PortalProps = $props();
</script>

<DropdownMenuPrimitive.Portal {...restProps} />
