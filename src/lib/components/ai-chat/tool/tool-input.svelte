<script lang="ts">
	import { cn } from "../../../utils/index.js";
	import { JsonCodeBlock } from "../../json-code-block/index.js";

	interface ToolInputProps {
		class?: string;
		input: any;
		[key: string]: any;
	}

	let { class: className = "", input, ...restProps }: ToolInputProps = $props();

	let id = $props.id();
</script>

<div {id} class={cn("space-y-2 overflow-hidden p-4", className)} {...restProps}>
	<h4 class="text-muted-foreground text-xs font-medium tracking-wide uppercase">Parameters</h4>
	<!-- json-code-block (platform native): structured values ride directly —
	     ext-json correct, no stringify round-trip, copy CTA built in. Upstream
	     adaptation ledgered: the ai-elements code element is not vendored. -->
	<JsonCodeBlock code={input} copyable maxHeight="16rem" />
</div>
