import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * End-user contract of the vendored AI chat chrome (L1.a):
 *  - the conversation surface the user types into is built ONLY from the
 *    vendored AI Elements — never hand-written bubbles/composer
 *  - every scoped element exists as a module in the lib and is exported
 *    from the package root, so host and remote realms import the same chrome
 *  - the export surface is stable: conversation (thread+autoscroll), message,
 *    response (streaming markdown), prompt-input (composer), shimmer/loader
 *
 * The behavioral half of this contract (scroll pinning, streaming render,
 * composer submit) is DOM layout — jsdom cannot measure it honestly; it is
 * verified end-user in the browser prova del 9, never here.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const LIB = join(HERE, '..', 'src', 'lib');
const AI_CHAT = join(LIB, 'components', 'ai-chat');

const SCOPED_ELEMENTS = [
	'conversation',
	'message',
	'response',
	'prompt-input',
	'shimmer',
	'loader',
] as const;

describe('ai-chat vendored chrome — presence contract', () => {
	it('the ai-chat component directory exists in the lib', () => {
		expect(existsSync(AI_CHAT), 'src/lib/components/ai-chat/ must exist after vendoring').toBe(true);
	});

	for (const element of SCOPED_ELEMENTS) {
		it(`element "${element}" is vendored as a directory with its index`, () => {
			const dir = join(AI_CHAT, element);
			expect(existsSync(dir), `missing vendored element dir: ai-chat/${element}`).toBe(true);
			expect(existsSync(join(dir, 'index.ts')), `ai-chat/${element}/index.ts missing`).toBe(true);
		});
	}

	it('the package root index exports the ai-chat chrome', () => {
		const index = readFileSync(join(LIB, 'index.ts'), 'utf-8');
		expect(index.includes('ai-chat'), 'src/lib/index.ts must re-export the ai-chat chrome').toBe(true);
	});
});
