/**
 * Custom icon registry — lucide-vocabulary single glyphs AUTHORED by
 * Primebrick (24×24 grid, stroke 2, round caps/joins, `currentColor`):
 * icons our domain needs that lucide doesn't ship, drawn to lucide's own
 * guidelines so each stays a candidate for upstream contribution. The
 * node tuples ARE the lucide `icons/<name>.json` payload format — the
 * array below copies verbatim into the contribution PR; once lucide
 * ships the same name the entry is dropped and the glob resolves the
 * upstream glyph identically.
 *
 * `DynamicIcon` resolves this registry AFTER `SEMANTIC_ICONS` and
 * `COMPOSED_ICONS`, BEFORE the lucide glob — a custom name must never
 * collide with a lucide icon name (pinned by `test/custom-icons.test.ts`),
 * and unlike `SEMANTIC_ICONS` these glyphs are color-neutral: any
 * `ActionColor` chrome may pair with them (`validateActionChrome` does
 * not bind them).
 */

/** Node tuple — mirrors lucide's `IconNode` shape `[tag, attrs]` (the
 *  same shape `COMPOSED_ICONS.overlay_nodes` already uses). */
export type CustomIconNode = Array<[string, Record<string, string | number>]>;

/** trash-arrow-up — "restore from deleted": the lucide `trash` bin minus
 *  its two inner verticals, the bottom edge split around x=12 with an
 *  8-unit gap (the `archive-arrow-up`/`square-arrow-*-enter` edge-interrupt
 *  construction), and the canonical lucide up-arrow (`m9 15 3-3 3 3`
 *  chevron + shaft) centered on it — the shaft lands exactly on the
 *  baseline, reading as the row coming back OUT of the bin. Name follows
 *  the upstream convention: lucide deprecated `archive-restore` in favour
 *  of `archive-arrow-up` — icon names describe the shape, tags the
 *  semantics. */
export const TRASH_ARROW_UP_NODES: CustomIconNode = [
  ['path', { d: 'M3 6h18' }],
  ['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }],
  ['path', { d: 'M5 6v14a2 2 0 0 0 2 2h1' }],
  ['path', { d: 'M19 6v14a2 2 0 0 1-2 2h-1' }],
  ['path', { d: 'm9 15 3-3 3 3' }],
  ['path', { d: 'M12 12v10' }],
];

/** question-mark — the bare "?" glyph (arc + dot). Upstream lucide ships
 *  this name from 1.72.0; the pinned `@lucide/svelte` 1.70.0 predates it
 *  and only carries the composed variants (`circle-/badge-/message-…`).
 *  Node tuple copied verbatim from `lucide-static/icons/question-mark.svg`
 *  (ISC) — drop this entry once the pinned dep ships the name and the
 *  no-collision test flags it. */
export const QUESTION_MARK_NODES: CustomIconNode = [
  ['path', { d: 'M12 15c0-2.48 5-2.99 5-6.5a5 4.5 0 00-10 0' }],
  ['path', { d: 'M12 20h.01' }],
];

/** table-dictionary — the `table` construction (rect + header row + row
 *  divider) with the integer T11 column split at x=11: 8u narrow `code`
 *  column / 10u wide `label` column — the dict row anatomy. This is the
 *  upstream remediation of the rejected off-grid x=10.5 construction. */
export const TABLE_DICTIONARY_NODES: CustomIconNode = [
  ['path', { d: 'M11 3v18' }],
  ['rect', { width: 18, height: 18, x: 3, y: 3, rx: 2 }],
  ['path', { d: 'M3 9h18' }],
  ['path', { d: 'M3 15h18' }],
];

/** tables-dictionary — the plural dict-table construction in the upstream
 *  `files`/`folders` language: the detailed 15×15 dictionary table sits
 *  top-right (x7/y2, three equal 5u row bands, split at x=13.667 — the exact
 *  T11-proportional scale), while a same-size rear table peeks out bottom-left
 *  as an outer silhouette only. The 5u down-left offset keeps the plural
 *  stack legible at small sizes without doubling the internal grid. Name
 *  follows the upstream plural-element convention (`message-square` →
 *  `messages-square`, `user-round` → `users-round`): `tables` is the
 *  depicted plural element, `dictionary` the qualifier. */
export const TABLES_DICTIONARY_NODES: CustomIconNode = [
  ['path', { d: 'M13.667 2v15' }],
  ['rect', { width: 15, height: 15, x: 7, y: 2, rx: 2 }],
  ['path', { d: 'M7 7h15' }],
  ['path', { d: 'M7 12h15' }],
  ['path', { d: 'M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 1.732-1' }],
];


/** sequence-numeric-right — "1 › N →": an ordered progression from the
 *  first to the nth item — the numeric-sequencer glyph. The
 *  `layout-arrow-right` construction (arrow kept verbatim) with its two
 *  squares replaced by a numeric sequence: "1" as a diagonal-flag stem
 *  (no foot), "N" in the `arrow-down-a-z` geometric letter style (two
 *  stems + diagonal), and a `>` chevron apex-centred at cy=7.5 — the
 *  exact mid-height of the h5 glyphs — with equal ~4u gaps between
 *  tokens (group x3.5–20.5, the same span as the arrow). Uniform
 *  stroke 2, coordinates on the half-unit grid — contribution-ready.
 *  Name follows the shape-based upstream convention: subject
 *  (`sequence-numeric`) + direction qualifier (`-right`). */
export const SEQUENCE_NUMERIC_RIGHT_NODES: CustomIconNode = [
  ['path', { d: 'M3.5 6.5 5 5v5' }],
  ['path', { d: 'M9.5 10 12 7.5 9.5 5' }],
  ['path', { d: 'M16 10V5l4.5 5V5' }],
  ['path', { d: 'M3 18h18' }],
  ['path', { d: 'm18 21 3-3-3-3' }],
];

/** folder-box — the upstream bottom-right composite construction: the exact
 *  modern interrupted-folder outline already used by `folder-clock`, plus the
 *  scan/file isometric cube reused without scaling and translated (+5,+4.5)
 *  as the bottom-right modifier. The folder opening preserves the required
 *  visual separation while the cube remains large enough to read at 16/24px.
 *  Baked coordinates only — no transforms — so the tuple copies verbatim into
 *  the lucide contribution payload. */
export const FOLDER_BOX_NODES: CustomIconNode = [
  ['path', { d: 'M7 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2' }],
  ['path', { d: 'M12.264 13.752 17 16.5l4.737-2.748' }],
  ['path', { d: 'M12.995 13.014a2 2 0 0 0-.995 1.73v3.516a2 2 0 0 0 .996 1.73l3 1.74a2 2 0 0 0 2.008 0l3-1.74A2 2 0 0 0 22 18.26v-3.517a2 2 0 0 0-.995-1.73l-3-1.742a2 2 0 0 0-1.892-.064z' }],
  ['path', { d: 'M17 16.5V22' }],
];

export const CUSTOM_ICONS: Partial<Record<string, CustomIconNode>> = {
  'trash-arrow-up': TRASH_ARROW_UP_NODES,
  'question-mark': QUESTION_MARK_NODES,
  'table-dictionary': TABLE_DICTIONARY_NODES,
  'tables-dictionary': TABLES_DICTIONARY_NODES,
  'sequence-numeric-right': SEQUENCE_NUMERIC_RIGHT_NODES,
  'folder-box': FOLDER_BOX_NODES,
};
