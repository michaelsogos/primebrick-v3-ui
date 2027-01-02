/**
 * Priority semantics — the ONE mapping priority → icon + semaphoric color
 * for every surface that renders priority-tinted feedback: tooltip contents
 * (priority-tooltip-content), inline dynamic-state hints (PrimeField
 * hint_priority), any future priority line. Never duplicate the mapping in
 * consumers — the vocabulary is platform anatomy, not taste.
 *
 * Vocabulary (docs/ai/input-anatomy.md — priority vocabulary):
 *   HINT = format/usage guidance · INFORMATION = explainers and markers ·
 *   WARNING = irreversible/risky semantics · ERROR = hard constraints ·
 *   QUESTION/SUCCESS = rare.
 */
import { Info } from '../../vendor/lucide.js';
import { BadgeAlert } from '../../vendor/lucide.js';
import { BadgeX } from '../../vendor/lucide.js';
import { BadgeQuestionMark } from '../../vendor/lucide.js';
import { Lightbulb } from '../../vendor/lucide.js';
import { BadgeCheck } from '../../vendor/lucide.js';
import type { TooltipPriority } from '@primebrick/core';

export const PRIORITY_ICON_MAP = {
	INFORMATION: Info,
	WARNING: BadgeAlert,
	ERROR: BadgeX,
	QUESTION: BadgeQuestionMark,
	HINT: Lightbulb,
	SUCCESS: BadgeCheck,
} as const;

// Project semaphoric colors — defined in the host app's @theme block
// (text-info, text-warning, text-success, text-destructive).
export const PRIORITY_COLOR_MAP: Record<TooltipPriority, string> = {
	INFORMATION: 'text-info',
	WARNING: 'text-warning',
	ERROR: 'text-destructive',
	QUESTION: 'text-info',
	HINT: 'text-info',
	SUCCESS: 'text-success',
};
