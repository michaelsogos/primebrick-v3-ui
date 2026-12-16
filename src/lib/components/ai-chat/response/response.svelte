<script lang="ts">
	import { Streamdown, type StreamdownProps } from "streamdown-svelte";
	// Add plugins as needed
	// pnpm add @streamdown-svelte/code @streamdown-svelte/mermaid @streamdown-svelte/math @streamdown-svelte/cjk
	// import { code } from '@streamdown-svelte/code';
	// import { mermaid } from '@streamdown-svelte/mermaid';
	// import { math } from '@streamdown-svelte/math';
	// import { cjk } from '@streamdown-svelte/cjk';
	// import 'katex/dist/katex.min.css';

	import { useShikiDark } from "../shiki-theme.svelte.js";
	import githubDarkDefault from "@shikijs/themes/github-dark-default";
	import githubLightDefault from "@shikijs/themes/github-light-default";
	import { cn } from "../../../utils/index.js";
	type Props = StreamdownProps;

	let { content, class: className, components, ...restProps }: Props = $props();
	const shikiDark = useShikiDark();
	let currentTheme = $derived(
		shikiDark.dark ? "github-dark-default" : "github-light-default"
	);
</script>

<div class={cn("size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0", className)}>
	<Streamdown
		{content}
		baseTheme="shadcn"
		shikiTheme={currentTheme}
		shikiThemes={{
			"github-light-default": githubLightDefault,
			"github-dark-default": githubDarkDefault,
		}}
		// plugins={{ code, mermaid, math, cjk }}
		{...restProps}
	/>
</div>
