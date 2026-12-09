/**
 * Terms a chart can explain. The chart shows the term and reports a press; the host owns the
 * glossary (its text, language and popover), so no glossary content ships in this package.
 */
export type MingliTermKind =
	| "stem"
	| "branch"
	| "tenGod"
	| "lifeStage"
	| "strength"
	| "rowHeading"
	| "columnHeading"
	| "star"
	| "palace";

export interface MingliTerm {
	kind: MingliTermKind;
	/** The term as the chart shows it, such as 甲, 正官, 长生, 藏干, 紫微 or 命宫. */
	term: string;
}

/** Called when a term is pressed; when absent, terms are plain text. */
export type MingliTermPress = (term: MingliTerm) => void;
