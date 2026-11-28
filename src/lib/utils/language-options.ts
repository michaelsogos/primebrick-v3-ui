/**
 * `languageOptions()` — THE canonical language-picker vocabulary, lifted
 * out of the payload-map `values_source:"locales"` host resolution into
 * the single shared source every language picker consumes (user-ratified
 * DRY decision): the autowired `format:"lang"` form control AND the
 * payload-map resolver render the SAME options — one implementation,
 * never two.
 *
 * Shape: `{value, label, _flag}` — the ComboSelect contract
 * (`valueField`/`labelField`/`flagField`). The value IS the BCP-47 tag
 * (`it-IT`), so the popover union search covers the raw tag inherently;
 * the label is the AUTONYM — each language named in its own tongue via
 * `Intl.DisplayNames` in the tag itself — UI-language independent, the
 * standard language-picker anatomy.
 *
 * The vocabulary is the core `SUPPORTED_LANGUAGES` — THE platform
 * canonical list (DB CHECK constraints and the check-standards lint
 * mirror it). A language joins the picker only through that governed
 * release-scoped process, never by data.
 */
import { SUPPORTED_LANGUAGES } from '@primebrick/core';
import { flagCodeForBcp47 } from './flag-code.js';

export type LanguageOption = {
	/** The BCP-47 tag — the wire value (`it-IT`). */
	value: string;
	/** The autonym — `Italiano`, `Deutsch`, `British English`. */
	label: string;
	/** flag-icons country code for ComboSelect `flagField` rendering. */
	_flag?: string;
};

export function languageOptions(): LanguageOption[] {
	return SUPPORTED_LANGUAGES.map((tag) => ({
		value: tag,
		// Capitalized autonym (user-ratified 2026-11-28): orthographies
		// disagree on casing (Deutsch/English vs italiano/français) — the
		// canonical picker capitalizes the first letter uniformly, so the
		// list reads `Deutsch`, `Italiano (Italia)`, `Français (France)`.
		label: capitalizeAutonym(new Intl.DisplayNames([tag], { type: 'language' }).of(tag) ?? tag),
		_flag: flagCodeForBcp47(tag) ?? undefined,
	}));
}

/** First-letter uppercase, rest verbatim — Unicode-aware, no-op on
 *  uncased scripts (the label never gets mangled, only capitalized). */
function capitalizeAutonym(label: string): string {
	return label.replace(/^./u, (first) => first.toUpperCase());
}
