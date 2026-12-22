// Vendored from shadcn-svelte-extras tree-view — see tree-view.svelte header.
import type { WithChildren, WithoutChildren } from 'bits-ui';
import type { Snippet } from 'svelte';
import type { HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';

export type TreeViewRootProps = HTMLAttributes<HTMLDivElement>;

export type TreeViewFolderProps = WithChildren<{
	name: string;
	open?: boolean;
	class?: string;
	icon?: Snippet<[{ name: string; open: boolean }]>;
	/** Forwarded to the trigger — primebrick adaptation for select-on-click
	 *  tree semantics (the explorer filter-controller gesture). */
	onclick?: (e: MouseEvent) => void;
	/** Selection state — primebrick adaptation: the chevron of a SELECTED and
	 *  OPEN row wears the foreground emphasis like the text (user ratification
	 *  2026-12-23: "la chevron deve essere black o bold come il testo"). */
	selected?: boolean;
}>;

export type TreeViewFilePropsWithoutHTML = WithChildren<{
	name: string;
	icon?: Snippet<[{ name: string }]>;
}>;

export type TreeViewFileProps = WithoutChildren<HTMLButtonAttributes> &
	TreeViewFilePropsWithoutHTML;
