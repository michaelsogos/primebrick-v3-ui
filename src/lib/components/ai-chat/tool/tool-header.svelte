<script lang="ts">
	import { CollapsibleTrigger } from "../../collapsible/index.js";
	import { Badge } from "../../badge/index.js";
	import { cn } from "../../../utils/index.js";

	import { CircleCheck } from "../../../vendor/lucide.js";
	import { ChevronDown } from "../../../vendor/lucide.js";
	import { Circle } from "../../../vendor/lucide.js";
	import { Clock } from "../../../vendor/lucide.js";
	import { Wrench } from "../../../vendor/lucide.js";
	import { CircleX } from "../../../vendor/lucide.js";

	type ToolUIPartType = string;
	type ToolUIPartState =
		| "input-streaming"
		| "input-available"
		| "output-available"
		| "output-error";

	interface ToolHeaderProps {
		type: ToolUIPartType;
		state: ToolUIPartState;
		class?: string;
		[key: string]: any;
	}

	let { type, state, class: className = "", ...restProps }: ToolHeaderProps = $props();

	let getStatusBadge = $derived.by(() => {
		let labels = {
			"input-streaming": "Pending",
			"input-available": "Running",
			"output-available": "Completed",
			"output-error": "Error",
		} as const;

		let icons = {
			"input-streaming": Circle,
			"input-available": Clock,
			"output-available": CircleCheck,
			"output-error": CircleX,
		} as const;

		let IconComponent = icons[state];
		let label = labels[state];

		return { IconComponent, label };
	});
	let IconComponent = $derived(getStatusBadge.IconComponent);

	let id = $props.id();
</script>

<CollapsibleTrigger
	{id}
	class={cn("flex w-full items-center justify-between gap-4 p-3", className)}
	{...restProps}
>
	<div class="flex items-center gap-2">
		<Wrench class="text-muted-foreground size-4" />
		<span class="text-sm font-medium">{type}</span>
		<Badge class="gap-1.5 rounded-full text-xs" variant="secondary">
			<!-- <svelte:component
        this={getStatusBadge.IconComponent}
        class={cn(
          "size-4",
          state === "input-available" && "animate-pulse",
          state === "output-available" && "text-green-600",
          state === "output-error" && "text-red-600"
        )}
      /> -->
			<IconComponent
				class={cn(
					"size-4",
					state === "input-available" && "animate-pulse",
					state === "output-available" && "text-green-600",
					state === "output-error" && "text-red-600"
				)}
			/>

			{getStatusBadge.label}
		</Badge>
	</div>
	<ChevronDown
		class="text-muted-foreground size-4 transition-transform group-data-[state=open]:rotate-180"
	/>
</CollapsibleTrigger>
