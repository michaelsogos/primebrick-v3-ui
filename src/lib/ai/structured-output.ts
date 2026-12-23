/**
 * structured-output — the typed product surface over the vendored
 * StructuredOutputProcessor (Apache-2.0 HF, promoted from the bench artifact
 * in the L1-brain-tools slice).
 *
 * Why the constraint is non-negotiable doctrine: the quality battery
 * measured in-browser, on this exact stack, that a 4B-class local model
 * uses tools reliably ONLY under the mechanical constraint (arm-C: 100%
 * schema compliance; the native-format and prompt-only arms collapse).
 * The processor is a logits-level straitjacket: tokens that would violate
 * the schema are physically unscoreable — the model CANNOT emit malformed
 * output, whatever it "wants". Prompting alone is a wish; this is physics.
 *
 * Usage doctrine:
 * - the processor is STATEFUL and single-use — construct one per generation,
 *   never reuse across generations (the token constraint accumulates the
 *   committed output internally);
 * - call `warmup` once after model load — the tokenizer-derived tables cost
 *   hundreds of milliseconds on first construction, and that cost belongs
 *   in the load budget, never inside the first user turn;
 * - root composition (oneOf/anyOf) is empirically broken upstream — strict
 *   single-object schemas are the only shapes with proven enforcement
 *   (battery-measured, never assume otherwise).
 */
import type { PreTrainedTokenizer, LogitsProcessorList } from '../vendor/transformers.js';

// The vendored bundle is plain JS — the typed surface is declared here and
// the import is the only untyped boundary.
// @ts-expect-error — vendored .mjs carries no type declarations
import { StructuredOutputProcessor as VendoredProcessor } from '../vendor/transformers-structured-output-4.3.2.mjs';

/** The JSON-schema subset the constraint engine enforces — strict objects,
 *  enum/string/typed scalar leaves, never root compositions. */
export interface ConstraintSchema {
	type: 'object';
	properties: Record<string, unknown>;
	required?: readonly string[];
	additionalProperties?: boolean;
	[key: string]: unknown;
}

export interface ConstraintResponseFormat {
	type: 'json_schema';
	json_schema: ConstraintSchema;
}

/** Construct the single-use processor for one constrained generation. */
export function createConstraintProcessor(
	tokenizer: PreTrainedTokenizer,
	schema: ConstraintSchema,
): LogitsProcessorList {
	return new VendoredProcessor(tokenizer, { type: 'json_schema', json_schema: schema }) as LogitsProcessorList;
}

/** Pay the tokenizer-table cost once, at load time — never inside the
 *  first user turn. */
export function warmupConstraintProcessor(tokenizer: PreTrainedTokenizer): void {
	(VendoredProcessor as { warmup?: (t: PreTrainedTokenizer) => void }).warmup?.(tokenizer);
}
