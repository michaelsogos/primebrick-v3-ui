<script lang="ts">
	import { Button, type ButtonProps } from "../../../button/index.js";
	import { cn } from "../../../../utils/index.js";
	import { ChevronRight } from "../../../../vendor/lucide.js";
	import type { Snippet } from "svelte";
	import { getMessageBranchContext } from "../context/message-context.svelte.js";

	type MessageButtonProps = Omit<ButtonProps, "children" | "type" | "href">;

	type Props = MessageButtonProps & {
		class?: string;
		children?: Snippet;
	};

	let { class: className, children, ...restProps }: Props = $props();

	const branchContext = getMessageBranchContext();

	const isDisabled = $derived(branchContext.totalBranches <= 1);
</script>

<Button
	aria-label="Next branch"
	disabled={isDisabled}
	onclick={() => branchContext.goToNext()}
	size="icon"
	type="button"
	variant="ghost"
	class={cn("size-7", className)}
	{...restProps}
>
	{#if children}
		{@render children()}
	{:else}
		<ChevronRight class="size-3.5" />
	{/if}
</Button>
