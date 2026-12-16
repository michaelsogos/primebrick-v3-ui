/**
 * `useVocabField` — the entity-backed client-dictionary field engine.
 *
 * Consumes the `options_source: {entity, value_field, label_field?}`
 * declaration (core `MetaColumnOptionsSource`) exactly as authored in the
 * consumer entity's meta — the dev declares, every surface auto-wires:
 *
 *   - options are the DISTINCT values of `value_field` across the source
 *     entity's rows — distinct semantics are intrinsic to the shape;
 *   - the complete dict-sized vocabulary is fetched ONCE per service+entity
 *     (shared globalThis cache, in-flight dedup) and never server-paged;
 *   - when the column carries `depends_on.filter_field`, the governed
 *     cascade semantics apply client-side with zero refetch on pivot
 *     change: disabled-until-pivot, reset-on-pivot-change (a stale
 *     dependent value is a silent integrity leak), auto-select when
 *     exactly one scoped option survives (the degenerate no-choice case —
 *     user-ratified arch-wide semantic 2026-12-15; multi-option
 *     dependents stay a deliberate user selection);
 *   - labels default to the value itself (self-describing natural keys);
 *     `label_field` opts into another source-row column.
 *
 * Environment-neutral by construction: all I/O rides the named
 * service-api bridge slots (`getServiceApi`), so the same composable runs
 * in the host realm AND inside remote module bundles. Consumption is one
 * line per field — the sheet/form binds `value` and renders `options` /
 * `disabled`:
 *
 *   const model = useVocabField({ service: 'ai', entity: 'ai_cerebellum', column: 'model_id' });
 *   const dtype = useVocabField({ service: 'ai', entity: 'ai_cerebellum', column: 'dtype',
 *                                 pivot: () => model.value });
 *
 * Fail-closed doctrine (mirrors `depends-on.ts`): a missing/mismatched
 * declaration never throws mid-render — the field stays disabled and the
 * dev console carries the trace. A declared `depends_on.filter_field`
 * without a `pivot` accessor is a construction misuse — same treatment.
 */
import { DEV } from 'esm-env';
import { isEntityBackedOptionsSource, type EntityMeta, type MetaColumn } from '@primebrick/core';
import { extJsonParse } from '@primebrick/core';
import { getServiceApi } from '../bridges.js';

// ─── shared caches (globalThis — survives dev/HMR module forks, same
//     doctrine as the bridges registry) ───

type MetaEntry = { data?: EntityMeta; inFlight?: Promise<EntityMeta> };
type RowsEntry = { rows?: Record<string, unknown>[]; inFlight?: Promise<Record<string, unknown>[]> };

const META_KEY = '__pbVocabMetaCache__';
const ROWS_KEY = '__pbVocabRowsCache__';

function metaStore(): Map<string, MetaEntry> {
	const g = globalThis as Record<string, unknown>;
	if (!(g[META_KEY] instanceof Map)) g[META_KEY] = new Map<string, MetaEntry>();
	return g[META_KEY] as Map<string, MetaEntry>;
}

function rowsStore(): Map<string, RowsEntry> {
	const g = globalThis as Record<string, unknown>;
	if (!(g[ROWS_KEY] instanceof Map)) g[ROWS_KEY] = new Map<string, RowsEntry>();
	return g[ROWS_KEY] as Map<string, RowsEntry>;
}

/** `GET /api/v1/entities/<entity>/meta` once per service+entity — cached,
 *  in-flight deduped, rejection never poisons the slot. */
export function fetchVocabEntityMeta(service: string, entity: string): Promise<EntityMeta> {
	const key = `${service}/${entity}`;
	const entry = metaStore().get(key) ?? {};
	if (entry.data) return Promise.resolve(entry.data);
	if (entry.inFlight) return entry.inFlight;
	const inFlight = (async () => {
		const res = await getServiceApi(service)(`/api/v1/entities/${entity}/meta`);
		if (!res.ok) throw new Error(`vocab meta fetch failed for ${key} (${res.status})`);
		const meta = await res.text().then((t) => extJsonParse<EntityMeta>(t));
		entry.data = meta;
		return meta;
	})();
	entry.inFlight = inFlight;
	metaStore().set(key, entry);
	inFlight.finally(() => {
		if (entry.inFlight === inFlight) entry.inFlight = undefined;
	});
	return inFlight;
}

/** Drop one cached meta — write/deploy invalidation entry point. */
export function invalidateVocabEntityMeta(service: string, entity: string): void {
	const key = `${service}/${entity}`;
	const entry = metaStore().get(key);
	if (!entry) return;
	entry.data = undefined;
	entry.inFlight = undefined;
}

/** The COMPLETE row set of a dict-sized entity — fetched once per
 *  service+entity, paginating the capped `/list` until exhausted. Rows are
 *  wire-shaped (`Record<string, unknown>`): the engine reads only the
 *  columns the declaration names, never a hand-maintained type.
 *
 *  `apiOverride` — the HOST realm passes its own authenticated fetch
 *  (service slots are bound only for a handful of services at boot, while
 *  the host can reach every service through its apiFetch plumbing); the
 *  cache key is unchanged, so host and remote realms still share the one
 *  row set per service+entity. */
export function fetchVocabRows(
	service: string,
	entity: string,
	apiOverride?: (path: string, init?: RequestInit) => Promise<Response>,
): Promise<Record<string, unknown>[]> {
	const key = `${service}/${entity}`;
	const entry = rowsStore().get(key) ?? {};
	if (entry.rows) return Promise.resolve(entry.rows);
	if (entry.inFlight) return entry.inFlight;
	const inFlight = (async () => {
		const api = apiOverride ?? getServiceApi(service);
		const rows: Record<string, unknown>[] = [];
		let page = 1;
		for (;;) {
			const params = new URLSearchParams({ page_size: '100', page: String(page) });
			const res = await api(`/api/v1/entities/${entity}/list?${params}`);
			if (!res.ok) throw new Error(`vocab rows fetch failed for ${key} (${res.status})`);
			const data = await res
				.text()
				.then((t) => extJsonParse<{ rows: Record<string, unknown>[]; total?: number }>(t));
			rows.push(...(data.rows ?? []));
			if ((data.rows ?? []).length < 100 || (data.total !== undefined && rows.length >= data.total)) break;
			page++;
		}
		entry.rows = rows;
		return rows;
	})();
	entry.inFlight = inFlight;
	rowsStore().set(key, entry);
	inFlight.finally(() => {
		if (entry.inFlight === inFlight) entry.inFlight = undefined;
	});
	return inFlight;
}

/** Drop cached rows for one source entity — the invalidation entry point
 *  every writer of the source entity must hit (same contract as the
 *  AI-domain singletons: writes invalidate, readers never refetch). */
export function invalidateVocabRows(service: string, entity: string): void {
	const key = `${service}/${entity}`;
	const entry = rowsStore().get(key);
	if (!entry) return;
	entry.rows = undefined;
	entry.inFlight = undefined;
}

// ─── the field engine ───

/** Option shape — intersected with `Record<string, unknown>` so it feeds
 *  the ComboSelect `options` prop typing directly, no consumer cast. */
export type VocabFieldOption = Record<string, unknown> & { value: string; label: string };

function scalarString(v: unknown): string {
	if (v === undefined || v === null) return '';
	if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint') {
		return String(v);
	}
	return '';
}

/**
 * `deriveVocabOptions` — THE pure derivation shared by every surface:
 * the vendored engine (remote sheets) and the host form dispatcher
 * consume the same semantics, never two copies.
 *
 *   - rows are scoped client-side when a `depends_on.filter_field` edge
 *     applies: only source rows whose filter column equals the pivot
 *     value survive; an EMPTY pivot yields an empty scope (the control
 *     is disabled then anyway — the popover never opens);
 *   - options are the DISTINCT values of `source.value_field` across the
 *     scoped rows, first-occurrence order (the source entity's own list
 *     ordering is the truthful presentation order);
 *   - labels default to the value itself (self-describing natural keys);
 *     `label_field` opts into another source-row column.
 */
export function deriveVocabOptions(
	rows: readonly Record<string, unknown>[],
	source: { entity: string; value_field: string; label_field?: string },
	scope?: { filter_field: string; pivot_value: unknown },
): VocabFieldOption[] {
	let scoped = rows;
	if (scope !== undefined) {
		const pv = scalarString(scope.pivot_value);
		if (pv === '') return [];
		scoped = rows.filter((row) => scalarString(row[scope.filter_field]) === pv);
	}
	const seen = new Set<string>();
	const out: VocabFieldOption[] = [];
	for (const row of scoped) {
		const v = scalarString(row[source.value_field]);
		if (!v || seen.has(v)) continue;
		seen.add(v);
		const label = source.label_field ? scalarString(row[source.label_field]) : '';
		out.push({ value: v, label: label || v });
	}
	return out;
}

export interface VocabFieldApi {
	/** The field value — bindable (`bind:value={field.value}`). */
	value: string;
	readonly options: VocabFieldOption[];
	/** Governed disabled state — true while a declared pivot carries no
	 *  value, or when the declaration resolution failed closed. */
	readonly disabled: boolean;
	readonly loading: boolean;
	readonly error: string | null;
}

export interface UseVocabFieldOptions {
	/** Service-api slot owning BOTH the consumer entity meta and the source
	 *  entity rows (e.g. `'ai'`). */
	service: string;
	/** The CONSUMER entity whose meta authors the column declaration. */
	entity: string;
	/** The declared column key on that entity. */
	column: string;
	/** Reactive accessor of the pivot's current value — MANDATORY when the
	 *  column declares `depends_on` (construction misuse otherwise). Pass
	 *  `() => pivotField.value` for vocab pivots, or any record accessor. */
	pivot?: () => unknown;
}

function devTrace(message: string, ...rest: unknown[]): void {
	if (DEV) console.error(`[useVocabField] ${message}`, ...rest);
}

export function useVocabField(opts: UseVocabFieldOptions): VocabFieldApi {
	let value = $state('');
	let meta = $state<EntityMeta | undefined>(undefined);
	let rows = $state<Record<string, unknown>[] | undefined>(undefined);
	let loading = $state(true);
	let error = $state<string | null>(null);

	// Boot: resolve the consumer meta, then the source rows — once per
	// mount; the caches make repeat mounts free. The declaration decides
	// WHICH source entity to load, so rows wait for meta.
	$effect(() => {
		let cancelled = false;
		void (async () => {
			try {
				const m = await fetchVocabEntityMeta(opts.service, opts.entity);
				if (cancelled) return;
				meta = m;
				const col = m.columns.find((c: MetaColumn) => c.key === opts.column) as MetaColumn | undefined;
				const source = col?.options_source;
				if (!col || !isEntityBackedOptionsSource(source)) {
					error =
						`column "${opts.column}" of ${opts.entity} does not declare an entity-backed options_source — ` +
						`useVocabField consumes exactly that shape`;
					devTrace(error as string);
					loading = false;
					return;
				}
				const r = await fetchVocabRows(opts.service, source.entity);
				if (cancelled) return;
				rows = r;
				loading = false;
			} catch (err) {
				if (cancelled) return;
				error = err instanceof Error ? err.message : 'vocab field resolution failed';
				devTrace(error as string);
				loading = false;
			}
		})();
		return () => {
			cancelled = true;
		};
	});

	const column = $derived(
		meta?.columns.find((c: MetaColumn) => c.key === opts.column) as MetaColumn | undefined,
	);
	const source = $derived(
		column && isEntityBackedOptionsSource(column.options_source) ? column.options_source : undefined,
	);
	const dep = $derived(column?.depends_on);

	const pivotValue = $derived(opts.pivot?.());
	const pivotEmpty = $derived(pivotValue === undefined || pivotValue === null || pivotValue === '');

	// Declaration misuse, fail-closed: a depends_on.filter_field edge
	// without a pivot accessor can never scope — disabled forever, traced.
	const pivotMiswired = $derived(dep?.filter_field !== undefined && opts.pivot === undefined);
	$effect(() => {
		if (pivotMiswired) {
			devTrace(
				`column "${opts.column}" of ${opts.entity} declares depends_on.filter_field but no pivot accessor was passed — ` +
					`the field stays disabled (construction misuse)`,
			);
		}
	});

	// Scoped + distinct derivation — THE shared pure function, same
	// semantics the host dispatcher consumes (never two copies).
	const options = $derived.by((): VocabFieldOption[] => {
		if (!rows || !source) return [];
		return deriveVocabOptions(
			rows,
			source,
			dep?.filter_field !== undefined ? { filter_field: dep.filter_field as string, pivot_value: pivotValue } : undefined,
		);
	});

	const disabled = $derived(
		error !== null || pivotMiswired || (dep?.filter_field !== undefined && pivotEmpty),
	);

	// Governed cascade semantics — reset-on-pivot-change, then
	// auto-select-single. RESET: ANY pivot value transition wipes the
	// dependent (a stale dependent value is a silent integrity leak — the
	// wipe is unconditional even when the value would still be valid).
	// AUTO-SELECT: scoped to depends_on-carrying fields only — when exactly
	// one option survives the scoping, the value converges to it (the
	// degenerate no-choice case; multi-option stays deliberate).
	let lastPivot: unknown = undefined;
	let pivotPrimed = false;
	$effect(() => {
		const pv = pivotValue;
		const optsNow = options;
		if (!pivotPrimed) {
			pivotPrimed = true;
			lastPivot = pv;
		} else if (pv !== lastPivot) {
			lastPivot = pv;
			if (value) value = '';
		}
		if (dep?.filter_field !== undefined && optsNow.length === 1 && value !== optsNow[0].value) {
			value = optsNow[0].value;
		}
	});

	return {
		get value() {
			return value;
		},
		set value(v: string) {
			value = v;
		},
		get options() {
			return options;
		},
		get disabled() {
			return disabled;
		},
		get loading() {
			return loading;
		},
		get error() {
			return error;
		},
	};
}
