<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export type StepperStepDefinition = {
		/** Stable machine key — the consumer's content snippet switches on it. */
		id: string;
		title: string;
		description?: string;
	};

	export type StepperWizardProps = {
		/** The step rail definitions — titles/descriptions are the consumer's
		 *  (already-translated) strings: the ui package never owns copy. */
		steps: StepperStepDefinition[];
		/** Active step index — bindable, machine-driven by the parent. */
		value?: number;
		/** When true the rail is display-only: trigger clicks are inert — the
		 *  parent machine owns progression (ceremonies, gated flows). When
		 *  false, clicking a trigger navigates (free-form wizards). */
		linear?: boolean;
		orientation?: 'horizontal' | 'vertical';
		class?: string;
		/** The step body — mounted per active step. The ui package can never
		 *  know what a step IS: content is always the consumer's snippet. */
		content: Snippet<[index: number, step: StepperStepDefinition]>;
	};
</script>

<script lang="ts">
	// The declarative wizard — the user-ratified arch shape (2026-12-20): the
	// rail is composed from the steps prop, the per-step content mounts through
	// the consumer's snippet. Internally composed of the vendored primitives —
	// the animated separators/indicator ring are the adoption ask.
	import StepperRoot from './stepper.svelte';
	import StepperItem from './stepper-item.svelte';
	import StepperTrigger from './stepper-trigger.svelte';
	import StepperIndicator from './stepper-indicator.svelte';
	import StepperSeparator from './stepper-separator.svelte';
	import StepperTitle from './stepper-title.svelte';
	import StepperDescription from './stepper-description.svelte';
	import { cn } from '../../utils/index.js';

	let {
		steps,
		value = $bindable(0),
		linear = false,
		orientation = 'horizontal',
		class: className,
		content
	}: StepperWizardProps = $props();
</script>

<div class={cn('flex w-full flex-col gap-6', className)} data-testid="stepper-wizard">
	<StepperRoot bind:value {orientation}>
		{#each steps as s, i (s.id)}
			<StepperItem step={i}>
				<StepperTrigger step={i} disabled={linear} tabindex={linear ? -1 : 0}>
					<StepperIndicator step={i} />
					<div class="flex flex-col items-center gap-0.5">
						<StepperTitle>{s.title}</StepperTitle>
						{#if s.description}
							<StepperDescription>{s.description}</StepperDescription>
						{/if}
					</div>
				</StepperTrigger>
				{#if i < steps.length - 1}
					<StepperSeparator />
				{/if}
			</StepperItem>
		{/each}
	</StepperRoot>

	<div data-testid="stepper-content" class="min-w-0">
		{@render content(value, steps[value])}
	</div>
</div>
