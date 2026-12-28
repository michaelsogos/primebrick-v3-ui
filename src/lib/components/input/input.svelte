<script lang="ts">
	import type { HTMLInputAttributes, HTMLInputTypeAttribute } from "svelte/elements";
	import { cn, type WithElementRef } from "../../utils/index.js";

	type InputType = Exclude<HTMLInputTypeAttribute, "file">;

	type Props = WithElementRef<
		Omit<HTMLInputAttributes, "type"> &
			({ type: "file"; files?: FileList } | { type?: InputType; files?: undefined })
	>;

	let {
		ref = $bindable(null),
		value = $bindable(),
		type,
		files = $bindable(),
		class: className,
		"data-slot": dataSlot = "input",
		...restProps
	}: Props = $props();
</script>

{#if type === "file"}
	<!-- NEVER bind:value on a file input — the browser forbids programmatic
	     writes of non-empty values (InvalidStateError). The binding reads the
	     fakepath into the var on change, then the reset of the DOM element
	     (consumers clear inputs after upload) diverges and svelte's write-back
	     throws at every single upload — measured in the drivex lane explorer
	     2026-12-28 (spec-q6 U1). bind:files is the honest channel. -->
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			"selection:bg-primary selection:text-primary-foreground ring-offset-background placeholder:text-muted-foreground flex h-9 w-full min-w-0 rounded-md border-primary-gradient px-3 pt-1.5 text-sm font-medium shadow-xs transition-all outline-hidden disabled:cursor-not-allowed disabled:border-disabled hover:brightness-105",
			"disabled:hover:brightness-100",
			"focus-visible:ring-ring/50 focus-visible:ring-[3px]",
			"aria-invalid:border-destructive-gradient aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
			className
		)}
		type="file"
		bind:files
		{...restProps}
	/>
{:else}
	<span data-animated-border class="relative block w-full">
		<input
			bind:this={ref}
			data-slot={dataSlot}
			class={cn(
				"selection:bg-primary selection:text-primary-foreground ring-offset-background placeholder:text-muted-foreground relative z-1 flex h-9 w-full min-w-0 rounded-md border-primary-gradient px-3 py-1 text-base shadow-xs transition-all outline-hidden disabled:cursor-not-allowed disabled:border-disabled md:text-sm hover:brightness-105",
				"disabled:hover:brightness-100",
				"focus-visible:ring-ring/50 focus-visible:ring-[3px]",
				"aria-invalid:border-destructive-gradient aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
				className
			)}
			{type}
			bind:value
			{...restProps}
		/>
	</span>
{/if}
