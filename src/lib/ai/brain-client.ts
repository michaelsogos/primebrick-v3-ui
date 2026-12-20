/**
 * brain-client.ts — thin typed driver over the vendored inference worker
 * (`@primebrick/ui/ai/ai-worker?worker`). Framework-neutral plain TS: the
 * caller owns reactivity, this class owns the message protocol.
 *
 * The worker constructor is INJECTED, never imported here: `?worker`
 * resolution is consumer-build-specific (host vite vs remote module chunk),
 * so each consumer performs its own import and passes the constructor in:
 *
 *   import AiWorker from '@primebrick/ui/ai/ai-worker?worker';
 *   const brain = createBrainClient(AiWorker);
 *
 * Protocol (mirrored from the worker, never invented):
 *   in : { type: 'load', model_id, dtype, kv_cache_reuse?, session_options?, wasm_num_threads? }
 *        { type: 'generate', messages, params }
 *        { type: 'dispose' }
 *   out: load_started / load_phase('downloading'|'vram') / load_progress / download_bytes
 *        load_complete / load_error
 *        stream({token}) / stream_complete({text}) / stream_error / generation_idle
 *        dispose_complete
 */
export interface BrainLoadOptions {
	model_id: string;
	dtype: string;
	device?: string;
	kv_cache_reuse?: boolean;
	session_options?: Record<string, unknown>;
	wasm_num_threads?: number;
}

export interface BrainProgress {
	phase: 'downloading' | 'vram';
	progress?: number;
	file?: string | null;
	total_files?: number;
	completed_files?: number;
	bytes_received?: number;
}

export interface BrainGenerateParams {
	max_new_tokens: number;
	temperature: number;
	top_p: number;
	repetition_penalty: number;
	do_sample?: boolean;
	enable_thinking?: boolean;
	tools?: unknown[];
	/** Mechanical constraint (L1-brain-tools): the JSON schema the
	 *  generation is physically forced into. Passthrough to the worker —
	 *  the client never interprets it. */
	constraint_schema?: Record<string, unknown>;
}

/** The semantic outcome of one generation round. `text` is always the
 *  user-visible truth (in constrained mode: the decoded text-field
 *  content, never the JSON machinery). `tool_call` is present when the
 *  brain committed to a complete, parseable call — the caller owns the
 *  confirmation machine; execution is never the worker's business. */
export interface BrainGenerateResult {
	text: string;
	tool_call?: { tool: string; args: Record<string, unknown> };
}

export interface BrainChatMessage {
	role: 'system' | 'user' | 'assistant' | 'tool';
	content: string;
	name?: string;
}

export interface BrainClientEvents {
	on_progress?: (progress: BrainProgress) => void;
	on_debug?: (step: string, payload: Record<string, unknown>) => void;
}

export interface BrainClient {
	/** Load the model — resolves on load_complete, rejects on load_error.
	 *  Progress flows through the events hook for the whole load. */
	load: (options: BrainLoadOptions) => Promise<void>;
	/** One generation round: tokens stream into onToken as they arrive;
	 *  resolves with the completed text. Rejects on stream_error or when
	 *  the worker is disposed mid-generation. */
	generate: (
		messages: BrainChatMessage[],
		params: BrainGenerateParams,
		onToken: (token: string) => void,
	) => Promise<BrainGenerateResult>;
	/** Whether a model finished loading and the worker is alive. */
	readonly ready: boolean;
	/** Deterministic shutdown — dispose then terminate. */
	dispose: () => Promise<void>;
}

interface WorkerOutMessage {
	type: string;
	token?: string;
	text?: string;
	error?: string;
	phase?: 'downloading' | 'vram';
	progress?: number;
	file?: string | null;
	total_files?: number;
	completed_files?: number;
	bytes?: number;
	step?: string;
	[key: string]: unknown;
}

/** Factory-injected worker client — the caller owns the instantiation
 *  contract because it is context-dependent: vite `?worker` in the host,
 *  a module-assets URL in remote chunks. The client never guesses. */
export function createBrainClient(
	createWorker: () => Worker,
	events: BrainClientEvents = {},
): BrainClient {
	let worker: Worker | null = null;
	let is_ready = false;
	let load_resolve: (() => void) | null = null;
	let load_reject: ((err: Error) => void) | null = null;
	let gen_resolve: ((result: BrainGenerateResult) => void) | null = null;
	let gen_tool_call: { tool: string; args: Record<string, unknown> } | undefined;
	let gen_reject: ((err: Error) => void) | null = null;
	let gen_on_token: ((token: string) => void) | null = null;
	let gen_text = '';
	let bytes_received = 0;

	function settle_load_error(message: string): void {
		const reject = load_reject;
		load_resolve = null;
		load_reject = null;
		reject?.(new Error(message));
	}

	function settle_generate_error(message: string): void {
		const reject = gen_reject;
		gen_resolve = null;
		gen_reject = null;
		gen_on_token = null;
		reject?.(new Error(message));
	}

	function onMessage(event: MessageEvent<WorkerOutMessage>): void {
		const msg = event.data;
		switch (msg.type) {
			case 'load_complete':
				is_ready = true;
				load_resolve?.();
				load_resolve = null;
				load_reject = null;
				break;
			case 'load_error':
				is_ready = false;
				settle_load_error(msg.error ?? 'load failed');
				break;
			case 'load_phase':
			case 'load_progress':
				bytes_received = 0;
				events.on_progress?.({
					phase: msg.phase ?? 'downloading',
					progress: msg.progress,
					file: msg.file,
					total_files: msg.total_files,
					completed_files: msg.completed_files,
				});
				break;
			case 'download_bytes':
				bytes_received += msg.bytes ?? 0;
				events.on_progress?.({ phase: 'downloading', bytes_received });
				break;
			case 'stream':
				if (typeof msg.token === 'string') {
					gen_text += msg.token;
					gen_on_token?.(msg.token);
				}
				break;
			case 'tool_call':
				// Posted by the worker before stream_complete when the constrained
				// output committed to a complete call — captured, surfaced in the
				// resolution. Never executed here: consent is the caller's machine.
				if (typeof msg.tool === 'string') {
					gen_tool_call = {
						tool: msg.tool,
						args: (msg.args && typeof msg.args === 'object') ? msg.args as Record<string, unknown> : {},
					};
				}
				break;
			case 'stream_complete': {
				const resolve = gen_resolve;
				const tool_call = gen_tool_call;
				gen_resolve = null;
				gen_reject = null;
				gen_on_token = null;
				gen_tool_call = undefined;
				resolve?.({ text: msg.text ?? gen_text, ...(tool_call ? { tool_call } : {}) });
				break;
			}
			case 'stream_error':
				settle_generate_error(msg.error ?? 'generation failed');
				break;
			case 'debug':
				events.on_debug?.(msg.step ?? 'unknown', msg);
				break;
			// load_started / generation_idle / measure / dispose bookkeeping —
			// informational, the client drives its own state machine.
		}
	}

	function onError(event: ErrorEvent): void {
		const message = event.message || 'worker crashed';
		settle_load_error(message);
		settle_generate_error(message);
	}

	function ensureWorker(): Worker {
		if (worker) return worker;
		worker = createWorker();
		worker.addEventListener('message', onMessage as EventListener);
		worker.addEventListener('error', onError);
		return worker;
	}

	return {
		get ready() {
			return is_ready;
		},

		load(options: BrainLoadOptions): Promise<void> {
			if (load_reject) settle_load_error('superseded by a new load');
			const w = ensureWorker();
			return new Promise<void>((resolve, reject) => {
				load_resolve = resolve;
				load_reject = reject;
				w.postMessage({ type: 'load', ...options });
			});
		},

		generate(
			messages: BrainChatMessage[],
			params: BrainGenerateParams,
			onToken: (token: string) => void,
		): Promise<{ text: string }> {
			const w = worker;
			if (!w || !is_ready) return Promise.reject(new Error('brain not loaded'));
			if (gen_reject) return Promise.reject(new Error('generation already in progress'));
			gen_text = '';
			gen_tool_call = undefined;
			return new Promise<BrainGenerateResult>((resolve, reject) => {
				gen_resolve = resolve;
				gen_reject = reject;
				gen_on_token = onToken;
				w.postMessage({ type: 'generate', messages, params });
			});
		},

		async dispose(): Promise<void> {
			const w = worker;
			worker = null;
			is_ready = false;
			settle_generate_error('brain disposed');
			settle_load_error('brain disposed');
			if (!w) return;
			await new Promise<void>((resolve) => {
				const cleanup = (): void => {
					w.removeEventListener('message', onMessage as EventListener);
					w.terminate();
					resolve();
				};
				const completeHandler = (event: MessageEvent<WorkerOutMessage>): void => {
					if (event.data?.type === 'dispose_complete') cleanup();
				};
				w.addEventListener('message', completeHandler as EventListener);
				// No timeout by design — the worker must release ONNX sessions and
				// WebGPU buffers before termination; a wedged worker is terminated
				// by the page lifecycle anyway (workers die with their owner).
				try {
					w.postMessage({ type: 'dispose' });
				} catch {
					cleanup();
				}
			});
		},
	};
}
