<script lang="ts">
	// Vendored-adapted from more-shadcn-svelte stepper (upstream kevwpl/more-shadcn-svelte,
	// MIT) — Button through the package's own component plane, never a raw import.
	import { cn } from '../../utils/index.js';
	import Button from '../button/button.svelte';
	import { getStepperContext } from './ctx.js';
	import type { Snippet } from 'svelte';

	let {
		step,
		class: className,
		disabled = false,
		children,
		...rest
	}: {
		step: number;
		class?: string;
		disabled?: boolean;
		children: Snippet;
		[key: string]: unknown;
	} = $props();

	const ctx = getStepperContext();
	let isVertical = $derived(ctx.orientation() === 'vertical');
</script>

<Button
	variant="ghost"
	{disabled}
	onclick={() => ctx.setStep(step)}
	class={cn(
		'flex h-auto items-center justify-center gap-3 p-2 hover:bg-transparent',
		!isVertical && 'flex-col',
		isVertical && 'flex-row justify-start',
		className
	)}
	{...rest}
>
	{@render children()}
</Button>
