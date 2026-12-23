<script lang="ts">
	import { cn } from "../../../utils/index.js";
	import { JsonCodeBlock } from "../../json-code-block/index.js";
	import type { Snippet } from "svelte";

	interface ToolOutputProps {
		class?: string;
		output?: any;
		errorText?: string;
		children?: Snippet;
		[key: string]: any;
	}

	let {
		class: className = "",
		output,
		errorText,
		children,
		...restProps
	}: ToolOutputProps = $props();

	let shouldRender = $derived.by(() => {
		return !!(output || errorText);
	});

	// Structured outputs render as ext-json blocks; scalar outputs as plain
	// text — never force a scalar into a JSON frame it isn't.
	let structured = $derived(output !== null && typeof output === "object");

	let id = $props.id();
</script>

{#if shouldRender}
	<div {id} class={cn("space-y-2 p-4", className)} {...restProps}>
		<h4 class="text-muted-foreground text-xs font-medium tracking-wide uppercase">
			{errorText ? "Error" : "Result"}
		</h4>
		<div
			class={cn(
				"overflow-x-auto rounded-md text-xs [&_table]:w-full",
				errorText ? "bg-destructive/10 text-destructive" : "bg-muted/50 text-foreground"
			)}
		>
			{#if errorText}
				<div class="p-3">{errorText}</div>
			{:else if structured}
				<JsonCodeBlock code={output} copyable maxHeight="16rem" />
			{:else}
				<div class="p-3">{String(output)}</div>
			{/if}
		</div>
	</div>
{/if}
