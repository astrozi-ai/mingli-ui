/**
 * What one palace cell shows in each 排盘 mode, as plain data: lookups over the view layers only,
 * so the cell component stays a renderer and the rules can be read (and tested) in one place.
 *
 * The rules follow AstroZi's mobile board:
 * - 四化盘 shows 主星, 辅星, 煞星 and 桃花星 with their 生年四化 and 自化 marks; 杂曜 and the
 *   博士 / 岁前 / 将前 rows are hidden. Pressing a palace marks the stars its stem flies onto.
 * - 三合盘 shows every star group, the 博士 / 岁前 / 将前 rows, 大限 / 流年 运曜 and the 运限
 *   四化 tags; it hides 生年 and 自化 marks and shows 借星 on empty palaces.
 * - In both, the palaces in the selected palace's 三方四正 are marked as related.
 */
import type {
	ZiweiBoardCell,
	ZiweiBoardStar,
	ZiweiEmptyPalaceBorrowingView,
	ZiweiPalaceNetworkView,
	ZiweiSanheLayerView,
	ZiweiSelfSihuaMark,
	ZiweiSihua,
	ZiweiSihuaLayerView,
	ZiweiTimingLayerView,
	ZiweiTimingPalaceView,
	ZiweiTimingSihuaSource,
} from "@iching/ziwei/view";

/** 四化盘 or 三合盘. */
export type ZiweiBoardMode = "sihua" | "sanhe";

/** The palette group a star's name is drawn in. */
export type ZiweiStarTone = "main" | "auxiliary" | "malefic" | "romance" | "minor";

/** A 运限 四化 on a star: 生 (生年), 大 (大限), 年 (流年) or 月 (流月). */
export interface ZiweiTimingTag {
	source: ZiweiTimingSihuaSource;
	sihua: ZiweiSihua;
}

export interface ZiweiStarChip {
	name: string;
	tone: ZiweiStarTone;
	brightness: string | null;
	/** 生年四化 (四化盘 only). */
	birthSihua: ZiweiSihua | null;
	/** 自化 marks (四化盘 only). */
	selfSihua: readonly ZiweiSelfSihuaMark[];
	/** The 四化 the selected palace's stem flies onto this star (四化盘 only). */
	flying: ZiweiSihua | null;
	/** 运限 四化 on this star (三合盘 only). */
	timing: ZiweiTimingTag[];
}

export type ZiweiPalaceRelation = "selected" | "related" | null;

export interface ZiweiPalaceModel {
	cell: ZiweiBoardCell;
	main: ZiweiStarChip[];
	/** 辅星, then 煞星 and 桃花星. */
	auxiliary: ZiweiStarChip[];
	/** 杂曜 (三合盘 only). */
	minor: ZiweiStarChip[];
	/** 长生十二神. */
	lifecycle: string | null;
	/** 博士, 岁前 and 将前 (三合盘 only), top to bottom. */
	gods: string[];
	/** 大限 / 流年 运曜 such as 大陀 or 年禄 (三合盘 only). */
	supportStars: string[];
	/** 运限 palace names, 大限 then 流年 then 小限, such as 大福, 年兄 or 小限. */
	timingLabels: string[];
	/** The 流月 that falls here, and whether it is the one the host picked. */
	month: { label: string; isPicked: boolean } | null;
	relation: ZiweiPalaceRelation;
	/** 借星 for an empty palace (三合盘 only). */
	borrowing: ZiweiEmptyPalaceBorrowingView | null;
}

export interface ZiweiPalaceModelInput {
	mode: ZiweiBoardMode;
	selectedPalaceIndex: number | null;
	sihua?: ZiweiSihuaLayerView | null;
	sanhe?: ZiweiSanheLayerView | null;
	timing?: ZiweiTimingLayerView | null;
}

const NO_MARKS: readonly ZiweiSelfSihuaMark[] = [];

/**
 * 三方四正 of the selected palace, from the layer that matches the mode. With no palace selected it is the
 * layer's own, so a host can open the 三合盘 read from 命宫 with nothing pressed yet.
 */
function shownNetwork(input: ZiweiPalaceModelInput): ZiweiPalaceNetworkView | null {
	const network = input.mode === "sihua" ? input.sihua?.selectedNetwork : input.sanhe?.network;
	if (!network) return null;
	const { selectedPalaceIndex } = input;
	return selectedPalaceIndex === null || network.palaceIndex === selectedPalaceIndex ? network : null;
}

function relationOf(cell: ZiweiBoardCell, input: ZiweiPalaceModelInput): ZiweiPalaceRelation {
	if (cell.branchIndex === input.selectedPalaceIndex) return "selected";
	return shownNetwork(input)?.squarePalaceIndexes.includes(cell.branchIndex) ? "related" : null;
}

function timingPalace(cell: ZiweiBoardCell, input: ZiweiPalaceModelInput): ZiweiTimingPalaceView | undefined {
	return input.timing?.palaces.find((palace) => palace.branchIndex === cell.branchIndex);
}

function chip(
	star: ZiweiBoardStar,
	tone: ZiweiStarTone,
	cell: ZiweiBoardCell,
	input: ZiweiPalaceModelInput,
	timing: ZiweiTimingPalaceView | undefined,
): ZiweiStarChip {
	const sihuaMode = input.mode === "sihua";
	const flying = sihuaMode
		? (input.sihua?.selectedFlyingSihua.find(
				(entry) => entry.targetPalaceIndex === cell.branchIndex && entry.star === star.name,
			)?.sihua ?? null)
		: null;
	const tags = sihuaMode
		? []
		: (timing?.sihuaBadges ?? [])
				.filter((badge) => badge.star === star.name)
				.map((badge) => ({ source: badge.source, sihua: badge.sihua }));
	if (!sihuaMode && star.birthSihua && !tags.some((tag) => tag.source === "birth")) {
		tags.unshift({ source: "birth", sihua: star.birthSihua });
	}
	return {
		name: star.name,
		tone,
		brightness: star.brightness,
		birthSihua: sihuaMode ? star.birthSihua : null,
		selfSihua: sihuaMode ? star.selfSihua : NO_MARKS,
		flying,
		timing: tags,
	};
}

/** The cell's display model for the given mode and selection. */
export function buildZiweiPalaceModel(cell: ZiweiBoardCell, input: ZiweiPalaceModelInput): ZiweiPalaceModel {
	const sanhe = input.mode === "sanhe";
	const timing = timingPalace(cell, input);
	const toChips = (stars: readonly ZiweiBoardStar[], tone: ZiweiStarTone) =>
		stars.map((star) => chip(star, tone, cell, input, timing));
	const { minor } = cell.stars;
	return {
		cell,
		main: toChips(cell.stars.main, "main"),
		auxiliary: [
			...toChips(cell.stars.auxiliary, "auxiliary"),
			...toChips(minor.malefic, "malefic"),
			...toChips(minor.romance, "romance"),
		],
		minor: sanhe ? toChips(minor.adjective, "minor") : [],
		lifecycle: cell.twelveGods.lifecycle,
		gods: sanhe
			? [cell.twelveGods.boshi, cell.twelveGods.suiqian, cell.twelveGods.jiangqian].filter(
					(god): god is string => god !== null,
				)
			: [],
		supportStars: sanhe ? (timing?.supportStars ?? []).map((star) => star.name) : [],
		timingLabels: [timing?.majorLabel, timing?.yearlyLabel, timing?.minorLabel].filter(
			(label): label is NonNullable<typeof label> => Boolean(label),
		),
		month: timing?.monthlyLabel
			? { label: timing.monthlyLabel, isPicked: input.timing?.monthly?.palaceIndex === cell.branchIndex }
			: null,
		relation: relationOf(cell, input),
		borrowing: sanhe
			? (input.sanhe?.emptyPalaceBorrowing.find((entry) => entry.palaceIndex === cell.branchIndex) ?? null)
			: null,
	};
}

/** The cell at a grid position (row and column 0..3), or undefined for the center. */
export function ziweiCellAt(cells: readonly ZiweiBoardCell[], row: number, col: number): ZiweiBoardCell | undefined {
	return cells.find((cell) => cell.position.row === row && cell.position.col === col);
}

/** The prefix a 运限 四化 tag shows: 生, 大, 年 or 月. */
export const ZIWEI_TIMING_SOURCE_PREFIX: Record<ZiweiTimingSihuaSource, string> = {
	birth: "生",
	major: "大",
	yearly: "年",
	monthly: "月",
};
