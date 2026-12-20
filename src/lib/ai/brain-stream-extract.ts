/**
 * brain-stream-extract — incremental extraction of the user-visible truth
 * from the constrained output stream.
 *
 * The mechanical constraint (StructuredOutputProcessor) forces the model's
 * output to be schema-valid JSON — {"action":"respond","text":"…"} or
 * {"action":"call","tool":"…","args":{…}}. That JSON is the model's
 * straitjacket, NEVER the user's problem: the bubble must stream the
 * decoded content of the text field as it grows, and nothing else.
 *
 * This module is a truncation-tolerant incremental scanner: it consumes
 * the full accumulated raw output (re-scanned at every token — a few KB at
 * most, trivially cheap) and reports what is knowable so far. The
 * constraint guarantees well-formed structure; this scanner only has to
 * tolerate truncation, never malice.
 *
 * Pure module — no DOM, no svelte, no transformers. Unit-tested in node.
 */

export interface BrainStreamExtraction {
	/** null until the action string's closing quote exists in the bytes. */
	action: 'call' | 'respond' | string | null;
	/** Decoded user-visible content of the text field so far. */
	visibleText: string;
	/** The text field's closing quote has been seen. */
	textComplete: boolean;
	/** The root object's balanced closing brace has been seen. */
	objectComplete: boolean;
}

/** The backslash byte — carried as a constant so no string literal in this
 *  file ever embeds one (the logic is riddled with them by nature). */
const BS = String.fromCharCode(92);

const SIMPLE_ESCAPES: Record<string, string> = {
	'"': '"',
	[BS]: BS,
	'/': '/',
	b: String.fromCharCode(8),
	f: String.fromCharCode(12),
	n: String.fromCharCode(10),
	r: String.fromCharCode(13),
	t: String.fromCharCode(9),
};

/** Decode one string-body fragment, holding back an incomplete trailing
 *  escape sequence. A split unicode escape must never render as garbage
 *  for one frame — it is held until its bytes complete. */
function decodeFragment(raw: string, complete: boolean): string {
	let decoded = '';
	let i = 0;
	while (i < raw.length) {
		const ch = raw[i];
		if (ch !== BS) {
			decoded += ch;
			i += 1;
			continue;
		}
		// Escape sequence — needs at least the escape letter.
		if (i + 1 >= raw.length) {
			if (complete) {
				// terminal backslash in COMPLETE input is malformed — the
				// constraint makes it unreachable; surface it literally
				// rather than dropping bytes silently.
				decoded += BS;
				i += 1;
			}
			break;
		}
		const esc = raw[i + 1];
		if (esc === 'u') {
			if (i + 5 < raw.length) {
				const hex = raw.slice(i + 2, i + 6);
				if (/^[0-9a-fA-F]{4}$/.test(hex)) {
					decoded += String.fromCharCode(parseInt(hex, 16));
					i += 6;
					continue;
				}
			}
			if (!complete) break; // hold — bytes may still arrive
			decoded += BS;
			i += 1;
			continue;
		}
		const mapped = SIMPLE_ESCAPES[esc];
		if (mapped !== undefined) {
			decoded += mapped;
			i += 2;
			continue;
		}
		// Unknown escape — JSON forbids it and the constraint makes it
		// unreachable; pass through literally rather than inventing.
		decoded += esc;
		i += 2;
	}
	return decoded;
}

/** Scan the accumulated raw constrained output. */
export function extractBrainStream(accumulated: string): BrainStreamExtraction {
	const result: BrainStreamExtraction = {
		action: null,
		visibleText: '',
		textComplete: false,
		objectComplete: false,
	};

	let pos = 0;
	const len = accumulated.length;

	// Depth tracker — root object is depth 1. Keys are read at depth 1 only.
	let depth = 0;
	// Key pending its value — set after a key string closes at depth 1.
	let pendingKey: string | null = null;

	while (pos < len) {
		const ch = accumulated[pos];

		if (ch === '{' || ch === '[') {
			depth += 1;
			pos += 1;
			continue;
		}
		if (ch === '}' || ch === ']') {
			depth -= 1;
			if (depth === 0) result.objectComplete = true;
			pos += 1;
			continue;
		}

		if (ch === '"') {
			const isKeyPosition = depth === 1 && pendingKey === null;
			let cursor = pos + 1;
			let bodyRaw = '';
			let terminated = false;
			while (cursor < len) {
				const c = accumulated[cursor];
				if (c === BS) {
					if (cursor + 1 < len) {
						bodyRaw += c + accumulated[cursor + 1];
						cursor += 2;
						continue;
					}
					// dangling backslash at truncation boundary — incomplete
					bodyRaw += c;
					cursor += 1;
					break;
				}
				if (c === '"') {
					terminated = true;
					cursor += 1;
					break;
				}
				// bodyRaw keeps the RAW escape bytes — decoding happens in
				// decodeFragment only for fields we surface.
				bodyRaw += c;
				cursor += 1;
			}

			if (isKeyPosition) {
				if (terminated) {
					// Keys are plain ascii identifiers in this schema — no
					// escapes worth decoding (the constraint never emits any).
					pendingKey = bodyRaw;
				}
				pos = cursor;
				continue;
			}

			// value position
			if (pendingKey === 'action') {
				if (terminated) result.action = decodeFragment(bodyRaw, true);
				pendingKey = null;
				pos = cursor;
				continue;
			}
			if (pendingKey === 'text') {
				result.visibleText = decodeFragment(bodyRaw, terminated);
				if (terminated) {
					result.textComplete = true;
					pendingKey = null;
				}
				pos = cursor;
				continue;
			}
			// string value of an uninteresting key — skip
			if (terminated) pendingKey = null;
			pos = cursor;
			continue;
		}

		// A comma at depth 1 consumes the pending key either way.
		if (ch === ',' && depth === 1) pendingKey = null;
		pos += 1;
	}

	return result;
}
