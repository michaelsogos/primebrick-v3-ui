/**
 * FileUIPart — wire-shape of a file part in a chat message.
 * Vendored structural copy of the Vercel AI SDK `ai` package type
 * (ai-elements upstream depends on it; we carry the shape locally —
 * a file part is a stable 4-field contract, not worth the full SDK dep).
 * When the engine phase adopts the real SDK, this type stays
 * structurally compatible by design.
 */
export interface FileUIPart {
	type: "file";
	mediaType: string;
	filename?: string;
	url: string;
}

export type PromptInputUploadStatus = "uploading" | "uploaded" | "error";

export interface PromptInputAttachment {
	id: string;
	file: File;
	filename: string;
	mediaType: string;
	previewUrl?: string;
	remoteUrl?: string;
	uploadStatus?: PromptInputUploadStatus;
	error?: string;
}

export type FileWithId = PromptInputAttachment;

export interface Message {
	text: string;
	files?: FileUIPart[];
	attachments: PromptInputAttachment[];
}

export type ChatStatus = "submitted" | "streaming" | "error" | "ready";

export type PromptInputMessage = Message;
