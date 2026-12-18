/**
 * brain-stream-extract — the incremental scanner's contract, pinned byte
 * by byte. The scanner is the ONLY thing standing between the user and the
 * constraint's JSON machinery: a mistake here renders garbage in the
 * bubble or leaks grammar — both end-user-visible lies.
 *
 * Test inputs are built with explicit BS (backslash) concatenation so the
 * fixtures are byte-exact and independent of any transport escaping.
 */
import { describe, it, expect } from 'vitest';
import { extractBrainStream } from '../src/lib/ai/brain-stream-extract.js';

const BS = String.fromCharCode(92); // one literal backslash
const Q = String.fromCharCode(34); // one literal double quote

/** Build a respond-shaped accumulation with the given RAW json-escaped
 *  text-field body. */
function respondWith(bodyJsonEscaped: string, close = true): string {
	return (
		'{"action":"respond","text":"' + bodyJsonEscaped + (close ? '"}' : '')
	);
}

describe('extractBrainStream — truncation tolerance', () => {
	it('empty input knows nothing', () => {
		const r = extractBrainStream('');
		expect(r.action).toBeNull();
		expect(r.visibleText).toBe('');
		expect(r.textComplete).toBe(false);
		expect(r.objectComplete).toBe(false);
	});

	it('partial prefix never guesses', () => {
		for (const prefix of ['{', '{"', '{"act', '{"action"', '{"action":', '{"action":"res']) {
			const r = extractBrainStream(prefix);
			expect(r.action, `prefix ${prefix}`).toBeNull();
		}
	});

	it('action resolves exactly when the closing quote exists', () => {
		expect(extractBrainStream('{"action":"respond').action).toBeNull();
		expect(extractBrainStream('{"action":"respond"').action).toBe('respond');
		expect(extractBrainStream('{"action":"call"').action).toBe('call');
	});

	it('tolerates flexible whitespace', () => {
		const r = extractBrainStream('{ "action" : "respond" , "text" : "ciao" }');
		expect(r.action).toBe('respond');
		expect(r.visibleText).toBe('ciao');
		expect(r.objectComplete).toBe(true);
	});
});

describe('extractBrainStream — incremental text extraction', () => {
	it('text streams progressively as bytes arrive', () => {
		expect(extractBrainStream(respondWith('', false)).visibleText).toBe('');
		expect(extractBrainStream(respondWith('Ciao', false)).visibleText).toBe('Ciao');
		expect(extractBrainStream(respondWith('Ciao, come', false)).visibleText).toBe('Ciao, come');
		const closed = extractBrainStream(respondWith('Ciao, come stai'));
		expect(closed.visibleText).toBe('Ciao, come stai');
		expect(closed.textComplete).toBe(true);
		expect(closed.objectComplete).toBe(true);
	});

	it('decodes simple escapes in the visible text', () => {
		// JSON bytes carry escaped quote and newline sequences
		const body = 'a ' + BS + Q + 'b' + BS + Q + ' c' + BS + 'nd';
		const r = extractBrainStream(respondWith(body));
		expect(r.visibleText).toBe('a "b" c' + String.fromCharCode(10) + 'd');
	});

	it('decodes unicode escapes', () => {
		const body = BS + 'u00e8 vero';
		const r = extractBrainStream(respondWith(body));
		expect(r.visibleText).toBe(String.fromCharCode(0xe8) + ' vero');
	});

	it('HOLDS a split unicode escape — never renders garbage for one frame', () => {
		expect(extractBrainStream(respondWith(BS + 'u00', false)).visibleText).toBe('');
		expect(extractBrainStream(respondWith(BS + 'u00e', false)).visibleText).toBe('');
		expect(extractBrainStream(respondWith(BS + 'u00e8', false)).visibleText).toBe(String.fromCharCode(0xe8));
	});

	it('holds a trailing dangling backslash', () => {
		const r = extractBrainStream(respondWith('fine' + BS, false));
		expect(r.visibleText).toBe('fine');
	});
});

describe('extractBrainStream — the call branch', () => {
	it('a call carries no user-visible text while open', () => {
		const r = extractBrainStream('{"action":"call","tool":"open_canvas","args":{}');
		expect(r.action).toBe('call');
		expect(r.visibleText).toBe('');
	});

	it('nested objects in args never confuse the scan', () => {
		const r = extractBrainStream('{"action":"call","tool":"open_canvas","args":{"q":{"nested":"x"}}}');
		expect(r.action).toBe('call');
		expect(r.objectComplete).toBe(true);
	});

	it('text AFTER the call fields still extracts (schema permits)', () => {
		const r = extractBrainStream('{"action":"call","tool":"open_canvas","args":{},"text":"apro"}');
		expect(r.visibleText).toBe('apro');
	});
});

describe('extractBrainStream — adversarial content', () => {
	it('the word action inside text content never confuses the scan', () => {
		const body = 'he said ' + BS + Q + 'action' + BS + Q + ' loudly';
		const r = extractBrainStream(respondWith(body));
		expect(r.visibleText).toBe('he said "action" loudly');
		expect(r.action).toBe('respond');
	});

	it('braces inside text content never close the object early', () => {
		const r = extractBrainStream(respondWith('use { and } freely'));
		expect(r.visibleText).toBe('use { and } freely');
		expect(r.objectComplete).toBe(true);
	});
});
