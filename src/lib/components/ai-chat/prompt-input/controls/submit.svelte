<script lang="ts">
	import { cn } from "../../../../utils/index.js";
	import type { ChatStatus } from "../context/types.js";
	import { LoaderIcon } from "../../../../vendor/lucide.js";
	import { SendIcon } from "../../../../vendor/lucide.js";
	import { SquareIcon } from "../../../../vendor/lucide.js";
	import { XIcon } from "../../../../vendor/lucide.js";

	import {
		buttonVariants,
		type ButtonSize,
		type ButtonVariant,
	} from "../../../button/index.js";

	import type { HTMLButtonAttributes } from "svelte/elements";

	type SubmitClickEvent = MouseEvent & {
		currentTarget: EventTarget & HTMLButtonElement;
	};
	// indexing

	interface Props extends Omit<HTMLButtonAttributes, "type" | "onclick" | "aria-label"> {
		class?: string;
		variant?: ButtonVariant;
		size?: ButtonSize;
		status?: ChatStatus;
		onStop?: () => void;
		ref?: HTMLButtonElement | null;
		onclick?: (event: SubmitClickEvent) => void;
		children?: import("svelte").Snippet;
	}

	let {
		class: className,
		ref = $bindable(null),
		variant = "default",
		size = "icon",
		status = "ready",
		onStop,
		onclick,
		children,
		...props
	}: Props = $props();

	let isGenerating = $derived(status === "submitted" || status === "streaming");

	let Icon = $derived.by(() => {
		if (status === "submitted") {
			return LoaderIcon;
		} else if (status === "streaming") {
			return SquareIcon;
		} else if (status === "error") {
			return XIcon;
		}
		// for ready status, show send icon
		return SendIcon;
	});

	let buttonType = $derived.by((): "button" | "submit" => {
		return isGenerating ? "button" : "submit";
	});

	let ariaLabel = $derived.by(() => {
		return isGenerating ? "Stop" : "Submit";
	});

	let iconClass = $derived.by(() => {
		if (status === "submitted") {
			return "size-4 animate-spin";
		}
		return "size-4";
	});

	let handleClick = (event: SubmitClickEvent) => {
		if (isGenerating) {
			event.preventDefault();
			onStop?.();
			return;
		}

		onclick?.(event);
	};
</script>

<button
	bind:this={ref}
	aria-label={ariaLabel}
	class={cn(buttonVariants({ variant, size }), "gap-1.5 rounded-lg", className)}
	data-slot="button"
	type={buttonType}
	onclick={handleClick}
	{...props}
>
	{#if children}
		{@render children()}
	{:else}
		<Icon class={iconClass} />
	{/if}
</button>
