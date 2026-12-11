/**
 * Closed snapshot validators of the catalog's Host-bound components, one per snapshot type. Each is closed over the
 * view type its component reads: `@iching/bazi/view`, `@iching/ziwei/view`, or this package's chart views.
 * The cross-field rules reject what a component would otherwise draw as a made-up value, such as a 0.
 */
import type {
	BaziPaipanColumnKey,
	BaziPaipanDayunRef,
	BaziPaipanFortune,
	BaziPaipanFortuneDayun,
	BaziPaipanGanZhi,
	BaziPaipanGlyphs,
	BaziPaipanHiddenStem,
	BaziPaipanInteractionItem,
	BaziPaipanInteractionLayerKey,
	BaziPaipanInteractionLayerRef,
	BaziPaipanInteractionLevel,
	BaziPaipanInteractionNode,
	BaziPaipanInteractions,
	BaziPaipanInteractionType,
	BaziPaipanLiuyue,
	BaziPaipanNatalKey,
	BaziPaipanPillarColumn,
	BaziPaipanQiyun,
	BaziPaipanResolvedLayer,
	BaziPaipanSelection,
	BaziPaipanSummaryGroup,
	BaziPaipanSummaryGroupKey,
	BaziPaipanTable,
	BaziPaipanView,
	BaziPaipanYear,
} from "@iching/bazi/view";
import type {
	BranchName,
	BrightnessLabel,
	StemName,
	WallClock,
	ZiweiBoardAuxiliaryStar,
	ZiweiBoardCell,
	ZiweiBoardCenterView,
	ZiweiBoardMainStar,
	ZiweiBoardMajorPeriodSummary,
	ZiweiBoardMinorStar,
	ZiweiBoardSide,
	ZiweiBoardView,
	ZiweiEmptyPalaceBorrowingView,
	ZiweiFlyingSihuaEntry,
	ZiweiMajorPeriodPalaceLabel,
	ZiweiMinorPeriodPalaceLabel,
	ZiweiMinorStarSeries,
	ZiweiMonthlyLabel,
	ZiweiPalaceName,
	ZiweiPalaceNetworkView,
	ZiweiSanheLayerView,
	ZiweiSelfSihuaDirection,
	ZiweiSelfSihuaMarker,
	ZiweiSihua,
	ZiweiSihuaLayerView,
	ZiweiSihuaPalaceView,
	ZiweiSupportStar,
	ZiweiTimingLayerView,
	ZiweiTimingMonthlyView,
	ZiweiTimingPalaceView,
	ZiweiTimingSihuaBadge,
	ZiweiTimingSihuaSource,
	ZiweiTimingSupportStarSource,
	ZiweiYearlyPalaceLabel,
} from "@iching/ziwei/view";
import type {
	FiveElementDatum,
	FiveElementDistributionView,
	RadarAxisDatum,
	RadarChartView,
	RadarComparisonSeries,
	RadarTone,
} from "../charts/types";
import type { ElementName } from "../view-types";
import {
	array,
	boolean,
	type Check,
	dictionary,
	either,
	integer,
	literal,
	literals,
	nullable,
	number,
	object,
	optional,
	record,
	string,
	tuple,
} from "./check.ts";

/** The data a `ZiweiBoard` block draws: the board and center, and the layers for one selected palace. */
export interface ZiweiBoardSnapshot {
	readonly board: ZiweiBoardView;
	readonly center: ZiweiBoardCenterView;
	/** The selected palace's branch index (0 子 … 11 亥), or null. */
	readonly selectedPalaceIndex: number | null;
	/** `ziweiSihuaLayerView(chart, { palaceIndex: selectedPalaceIndex })`. */
	readonly sihua: ZiweiSihuaLayerView | null;
	/** `ziweiSanheLayerView(chart, { palaceIndex: selectedPalaceIndex })`; null when no palace is selected. */
	readonly sanhe: ZiweiSanheLayerView | null;
	/** `ziweiTimingLayerView(chart, …)` for the 大限 and 流年 shown. */
	readonly timing: ZiweiTimingLayerView | null;
}

const isNull: Check<null> = (raw, path) => (raw === null ? undefined : `${path}: expected null`);

const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;
const ELEMENTS = ["木", "火", "土", "金", "水"] as const;
const TEN_GODS = ["比肩", "劫财", "食神", "伤官", "偏财", "正财", "七杀", "正官", "偏印", "正印"] as const;
const LIFE_STAGES = ["长生", "沐浴", "冠带", "临官", "帝旺", "衰", "病", "死", "墓", "绝", "胎", "养"] as const;
const STRENGTHS = ["旺", "相", "休", "囚", "死"] as const;
const NATAL_KEYS = ["year", "month", "day", "hour"] as const;
const COLUMN_KEYS = ["liunian", "dayun", ...NATAL_KEYS] as const;

type TenGod = BaziPaipanHiddenStem["tenGod"];
type LifeStage = Exclude<BaziPaipanPillarColumn["lifeStage"], "-">;
type Strength = Exclude<BaziPaipanPillarColumn["strength"], "-">;

const stem = literals<StemName>()(STEMS);
const branch = literals<BranchName>()(BRANCHES);
const element = literals<ElementName>()(ELEMENTS);
const tenGod = literals<TenGod>()(TEN_GODS);
const columnKey = literals<BaziPaipanColumnKey>()(COLUMN_KEYS);
const strings = array(string);

// 八字 (`@iching/bazi/view`)

const pillarColumn = object<BaziPaipanPillarColumn>({
	stem: literals<StemName | "-">()([...STEMS, "-"]),
	branch: literals<BranchName | "-">()([...BRANCHES, "-"]),
	stemElement: nullable(element),
	branchElement: nullable(element),
	mainStar: literals<TenGod | "日主" | "-">()([...TEN_GODS, "日主", "-"]),
	hiddenStems: array(object<BaziPaipanHiddenStem>({ stem, tenGod, element })),
	lifeStage: literals<LifeStage | "-">()([...LIFE_STAGES, "-"]),
	strength: literals<Strength | "-">()([...STRENGTHS, "-"]),
	naYin: string,
});

/**
 * The table shows only `ageText` and `changeText`, and the block cites the numbers, so each text is the producer's
 * wording of its numbers (`buildQiyun` in `@iching/bazi/view`).
 */
const qiyun = object<BaziPaipanQiyun>(
	{
		years: integer,
		months: integer,
		changeYearDigit: integer,
		changeMonth: integer,
		ageText: string,
		changeText: string,
	},
	(value, path) => {
		const ageText = `${value.years}岁${value.months}个月`;
		if (value.ageText !== ageText) return `${path}/ageText: expected ${ageText}, the text of years and months`;
		const changeText = `逢${value.changeYearDigit}字年${value.changeMonth}月换大运`;
		if (value.changeText !== changeText) {
			return `${path}/changeText: expected ${changeText}, the text of changeYearDigit and changeMonth`;
		}
		return undefined;
	},
);

const ganZhi = object<BaziPaipanGanZhi>({ stem, branch });

const dayunRef: Check<BaziPaipanDayunRef> = either(
	object<Extract<BaziPaipanDayunRef, { kind: "period" }>>({ kind: literal("period"), index: integer }),
	object<Extract<BaziPaipanDayunRef, { kind: "none" }>>({ kind: literal("none") }),
);

const paipanYear = object<BaziPaipanYear>({
	year: integer,
	age: integer,
	ganZhi,
	table: object<BaziPaipanYear["table"]>({
		liunian: pillarColumn,
		dayun: dayunRef,
		shenSha: object<BaziPaipanYear["table"]["shenSha"]>({ liunian: strings, dayun: strings }),
	}),
	liuyue: array(object<BaziPaipanLiuyue>({ stem, branch, month: integer, solarTerm: string, dateStr: string })),
	interactionKey: string,
	dayunInteractionKey: string,
});

const layerKey = literals<BaziPaipanInteractionLayerKey>()(["original_chart", "dayun_activation", "liunian_trigger"]);

const interactionNode = object<BaziPaipanInteractionNode>({ stem, branch, id: columnKey });

const interactionItem = object<BaziPaipanInteractionItem>({
	id: string,
	type: literals<BaziPaipanInteractionType>()([
		"stem_combination",
		"same_pillar_hidden_combination",
		"branch_punishment",
		"branch_clash",
		"branch_destruction",
		"branch_absolute",
		"branch_piercing",
		"branch_six_combination",
		"branch_hidden_harmony",
		"branch_partial_three_combination",
		"branch_arch_combination",
		"branch_three_combination",
		"branch_three_gathering",
	]),
	label: string,
	nodeIds: array(columnKey),
	relationLevel: literals<BaziPaipanInteractionLevel>()(["heavenly_stem", "same_pillar_hidden", "earthly_branch"]),
	element: optional(element),
});

const layerRef = object<BaziPaipanInteractionLayerRef>({ key: layerKey, nodes: array(integer), items: array(integer) });

/** `BaziPillarTable`: `selectBaziPaipanYear(view, year)`. */
export const baziPaipanSelection = object<BaziPaipanSelection>({
	year: paipanYear,
	columns: record<BaziPaipanColumnKey>()(COLUMN_KEYS, pillarColumn),
	shenSha: record<BaziPaipanColumnKey>()(COLUMN_KEYS, strings),
	qiyun,
	interactions: object<BaziPaipanSelection["interactions"]>({
		layers: array(
			object<BaziPaipanResolvedLayer>({ key: layerKey, nodes: array(interactionNode), items: array(interactionItem) }),
		),
		summaryGroups: array(
			object<BaziPaipanSummaryGroup>({
				key: literals<BaziPaipanSummaryGroupKey>()([
					"original_stems",
					"original_branches",
					"original_pillars",
					"dayun_trigger",
					"liunian_trigger",
				]),
				layer: layerKey,
				itemIds: strings,
			}),
		),
	}),
});

const DAYUN_COUNT = 12;
const MONTH_COUNT = 12;

/**
 * Every year and month `buildBaziFortuneRows` can look up for the bound `selectedYear` (`reference.year`) is in
 * `years`: the reference year, the 小运 years from birth, and each 大运's decade, which the table can expand. The
 * twelve 大运 run one decade apart up to `yearRange.to`, keyed by start age, and each year lists its months in order.
 */
function fortuneTimeline(view: BaziPaipanView, path: string): string | undefined {
	const { from, to } = view.yearRange;
	const { dayun, firstDayunStartYear } = view.fortune;
	if (view.birthYear !== from) return `${path}/birthYear: expected ${from}, the first year of yearRange`;
	if (view.reference.year < from || view.reference.year > to) return `${path}/reference/year: expected a year in ${from}..${to}`;
	if (dayun.length !== DAYUN_COUNT) return `${path}/fortune/dayun: expected ${DAYUN_COUNT} major periods, got ${dayun.length}`;
	if (firstDayunStartYear < from) return `${path}/fortune/firstDayunStartYear: expected a year from ${from}`;
	const last = firstDayunStartYear + 10 * DAYUN_COUNT - 1;
	if (to !== last) return `${path}/yearRange/to: expected ${last}, the last year of the last major period`;
	const startAges = new Set<number>();
	for (const [index, item] of dayun.entries()) {
		const at = `${path}/fortune/dayun/${index}`;
		if (item.startYear !== firstDayunStartYear + 10 * index) return `${at}/startYear: expected ${firstDayunStartYear + 10 * index}`;
		if (startAges.size === startAges.add(item.startAge).size) return `${at}/startAge: ${item.startAge} appears twice`;
	}
	for (const [index, year] of view.years.entries()) {
		const at = `${path}/years/${index}/liuyue`;
		if (year.liuyue.length !== MONTH_COUNT) return `${at}: expected ${MONTH_COUNT} months, got ${year.liuyue.length}`;
		const month = year.liuyue.findIndex((item, i) => item.month !== i + 1);
		if (month !== -1) return `${at}/${month}/month: expected ${month + 1}`;
	}
	return undefined;
}

/** `BaziFortuneTable`: `BaziPaipanView` v1, whose `years` run over `yearRange` one year apart. */
export const baziPaipanView = object<BaziPaipanView>(
	{
		version: literal(1),
		reference: object<BaziPaipanView["reference"]>({ year: integer, month: integer }),
		birthYear: integer,
		gender: literals<BaziPaipanView["gender"]>()(["male", "female"]),
		dayMaster: object<BaziPaipanView["dayMaster"]>({ stem, element }),
		yearRange: object<BaziPaipanView["yearRange"]>({ from: integer, to: integer }),
		table: object<BaziPaipanTable>({
			natal: record<BaziPaipanNatalKey>()(NATAL_KEYS, pillarColumn),
			natalShenSha: record<BaziPaipanNatalKey>()(NATAL_KEYS, strings),
			dayunColumns: array(pillarColumn),
			qiyun,
		}),
		fortune: object<BaziPaipanFortune>({
			xiaoyun: nullable(
				object<NonNullable<BaziPaipanFortune["xiaoyun"]>>({ label: string, startAge: literal(1), endAge: integer }),
			),
			firstDayunStartYear: integer,
			dayun: array(
				object<BaziPaipanFortuneDayun>({ stem, branch, startAge: integer, endAge: integer, startYear: integer }),
			),
		}),
		glyphs: object<BaziPaipanGlyphs>({
			stems: record<StemName>()(STEMS, object<BaziPaipanGlyphs["stems"][StemName]>({ element, tenGod })),
			branches: record<BranchName>()(BRANCHES, object<BaziPaipanGlyphs["branches"][BranchName]>({ element, tenGod })),
		}),
		years: array(paipanYear),
		interactions: object<BaziPaipanInteractions>({
			pool: object<BaziPaipanInteractions["pool"]>({ nodes: array(interactionNode), items: array(interactionItem) }),
			original: layerRef,
			dayun: dictionary(layerRef),
			liunian: dictionary(layerRef),
		}),
	},
	(view, path) => {
		const { from, to } = view.yearRange;
		if (view.years.length !== to - from + 1) return `${path}/years: expected ${to - from + 1} years for ${from}..${to}`;
		const index = view.years.findIndex((year, i) => year.year !== from + i);
		return index === -1 ? fortuneTimeline(view, path) : `${path}/years/${index}/year: expected ${from + index}`;
	},
);

// 紫微 (`@iching/ziwei/view`)

/** An integer in `min..max`. */
const between =
	(min: number, max: number): Check<number> =>
	(raw, path) =>
		integer(raw, path) ?? ((raw as number) >= min && (raw as number) <= max ? undefined : `${path}: expected an integer in ${min}..${max}`);

const palaceIndex = between(0, 11);

/** Each item's branch is its branch index's, and no branch index appears twice. */
function branchIdentities(items: readonly { branchIndex: number; branch: BranchName }[], path: string): string | undefined {
	const seen = new Set<number>();
	for (const [index, item] of items.entries()) {
		const expected = BRANCHES[item.branchIndex];
		if (item.branch !== expected) return `${path}/${index}/branch: expected ${expected}, the branch of index ${item.branchIndex}`;
		if (seen.size === seen.add(item.branchIndex).size) return `${path}/${index}/branchIndex: ${item.branchIndex} appears twice`;
	}
	return undefined;
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const isLeapYear = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
const daysIn = (year: number, month: number) => (month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month - 1]!);
const palaceName = literals<ZiweiPalaceName>()([
	"命宫",
	"兄弟",
	"夫妻",
	"子女",
	"财帛",
	"疾厄",
	"迁移",
	"交友",
	"官禄",
	"田宅",
	"福德",
	"父母",
]);
const sihua = literals<ZiweiSihua>()(["禄", "权", "科", "忌"]);
const direction = literals<ZiweiSelfSihuaDirection>()(["outward", "inward"]);
const brightness = literals<BrightnessLabel>()(["庙", "旺", "得", "利", "平", "不", "闲", "陷"]);
const selfSihua = array(object<ZiweiBoardAuxiliaryStar["selfSihua"][number]>({ direction, sihua }));

const auxiliaryStar = object<ZiweiBoardAuxiliaryStar>({
	name: string,
	brightness: nullable(brightness),
	birthSihua: nullable(sihua),
	selfSihua,
});
const mainStar = object<ZiweiBoardMainStar>({ name: string, brightness, birthSihua: nullable(sihua), selfSihua });
const minorStar = object<ZiweiBoardMinorStar>({
	name: string,
	brightness: nullable(brightness),
	birthSihua: isNull,
	selfSihua,
	series: literals<ZiweiMinorStarSeries>()([
		"malefic",
		"romance",
		"adjective",
		"lifecycle",
		"boshi",
		"suiqian",
		"jiangqian",
	]),
});
const minorStars = array(minorStar);

const boardCell = object<ZiweiBoardCell>({
	branchIndex: palaceIndex,
	branch,
	stem,
	position: object<ZiweiBoardCell["position"]>({
		row: between(0, 3),
		col: between(0, 3),
		side: literals<ZiweiBoardSide>()(["top", "bottom", "left", "right"]),
	}),
	palaceName,
	isLifePalace: boolean,
	isBodyPalace: boolean,
	isLaiyinPalace: boolean,
	majorPeriodAges: object<ZiweiBoardCell["majorPeriodAges"]>({ startAge: integer, endAge: integer }),
	majorPeriod: object<ZiweiBoardCell["majorPeriod"]>({
		period: integer,
		startAge: integer,
		endAge: integer,
		startYear: integer,
		endYear: integer,
	}),
	minorPeriodAges: array(integer),
	yearlyAges: array(integer),
	stars: object<ZiweiBoardCell["stars"]>({
		main: array(mainStar),
		auxiliary: array(auxiliaryStar),
		minor: object<ZiweiBoardCell["stars"]["minor"]>({
			malefic: minorStars,
			romance: minorStars,
			adjective: minorStars,
			lifecycle: minorStars,
			boshi: minorStars,
			suiqian: minorStars,
			jiangqian: minorStars,
		}),
	}),
	twelveGods: object<ZiweiBoardCell["twelveGods"]>({
		lifecycle: nullable(string),
		boshi: nullable(string),
		suiqian: nullable(string),
		jiangqian: nullable(string),
	}),
});

/** The board draws the cell at each of the twelve positions round the 4×4 edge, and finds palaces by branch index. */
const boardView = object<ZiweiBoardView>(
	{
		cells: array(boardCell, 12),
		center: object<ZiweiBoardView["center"]>({ row: literal(1), col: literal(1), rowSpan: literal(2), colSpan: literal(2) }),
	},
	(view, path) => {
		const positions = new Set<string>();
		for (const [index, { position }] of view.cells.entries()) {
			const at = `${path}/cells/${index}/position`;
			const edge = position.row === 0 || position.row === 3 || position.col === 0 || position.col === 3;
			if (!edge) return `${at}: row ${position.row}, col ${position.col} is in the center`;
			if (positions.size === positions.add(`${position.row},${position.col}`).size) {
				return `${at}: row ${position.row}, col ${position.col} appears twice`;
			}
		}
		return branchIdentities(view.cells, `${path}/cells`);
	},
);

const centerView = object<ZiweiBoardCenterView>({
	gender: literals<ZiweiBoardCenterView["gender"]>()(["male", "female"]),
	localClock: object<WallClock>(
		{
			year: integer,
			month: between(1, 12),
			day: between(1, 31),
			hour: between(0, 23),
			minute: between(0, 59),
			second: integer,
		},
		(clock, path) => {
			const days = daysIn(clock.year, clock.month);
			return clock.day <= days ? undefined : `${path}/day: expected a day in 1..${days}`;
		},
	),
	lunar: object<ZiweiBoardCenterView["lunar"]>({
		year: integer,
		yearStem: stem,
		yearBranch: branch,
		month: between(1, 12),
		isLeapMonth: boolean,
		day: between(1, 30),
		placementMonth: integer,
		hourBranch: branch,
	}),
	bureau: object<ZiweiBoardCenterView["bureau"]>({
		name: literals<ZiweiBoardCenterView["bureau"]["name"]>()(["水二局", "木三局", "金四局", "土五局", "火六局"]),
		element,
		number: integer,
	}),
	lifeMaster: string,
	bodyMaster: string,
	lifePalaceIndex: palaceIndex,
	bodyPalaceIndex: palaceIndex,
	laiyinPalaceIndex: palaceIndex,
	ziYearDouJunIndex: palaceIndex,
	ziYearDouJunBranch: branch,
	birthYearSihua: object<ZiweiBoardCenterView["birthYearSihua"]>({ stem, lu: string, quan: string, ke: string, ji: string }),
	majorPeriodDirection: literals<ZiweiBoardCenterView["majorPeriodDirection"]>()(["clockwise", "counterclockwise"]),
	majorPeriods: array(
		object<ZiweiBoardMajorPeriodSummary>({
			period: integer,
			palaceIndex,
			branch,
			stem,
			palaceName,
			startAge: integer,
			endAge: integer,
			startYear: integer,
			endYear: integer,
		}),
	),
});

const network = object<ZiweiPalaceNetworkView>({
	palaceIndex,
	branch,
	wealthPalaceIndex: palaceIndex,
	wealthBranch: branch,
	careerPalaceIndex: palaceIndex,
	careerBranch: branch,
	oppositePalaceIndex: palaceIndex,
	oppositeBranch: branch,
	trinePalaceIndexes: tuple([palaceIndex, palaceIndex, palaceIndex]),
	trineBranches: tuple([branch, branch, branch]),
	squarePalaceIndexes: tuple([palaceIndex, palaceIndex, palaceIndex, palaceIndex]),
	squareBranches: tuple([branch, branch, branch, branch]),
	flankingPalaceIndexes: tuple([palaceIndex, palaceIndex]),
	flankingBranches: tuple([branch, branch]),
});

const flying = object<ZiweiFlyingSihuaEntry>({
	sourcePalaceIndex: palaceIndex,
	sourceBranch: branch,
	sourceStem: stem,
	targetPalaceIndex: palaceIndex,
	targetBranch: branch,
	star: string,
	sihua,
});

const selfMarker = object<ZiweiSelfSihuaMarker>({
	palaceIndex,
	branch,
	star: string,
	direction,
	sihua,
	sourcePalaceIndex: palaceIndex,
	sourceBranch: branch,
});

const sihuaLayer = object<ZiweiSihuaLayerView>({
	palaces: array(
		object<ZiweiSihuaPalaceView>({
			branchIndex: palaceIndex,
			branch,
			stem,
			palaceName,
			flyingSihua: tuple([flying, flying, flying, flying]),
			selfSihua: array(selfMarker),
		}),
		12,
	),
	selfSihuaMarkers: array(selfMarker),
	selectedPalaceIndex: nullable(palaceIndex),
	selectedFlyingSihua: array(flying),
	selectedNetwork: nullable(network),
});

const borrowing = object<ZiweiEmptyPalaceBorrowingView>({
	palaceIndex,
	branch,
	borrowedFromPalaceIndex: palaceIndex,
	borrowedFromBranch: branch,
	borrowedMainStars: strings,
});

const sanheLayer = object<ZiweiSanheLayerView>({
	selectedPalaceIndex: palaceIndex,
	selectedBranch: branch,
	network,
	emptyPalaceBorrowing: array(borrowing),
	selectedPalaceBorrowing: nullable(borrowing),
});

const monthlyLabel = literals<ZiweiMonthlyLabel>()([
	"正月",
	"二月",
	"三月",
	"四月",
	"五月",
	"六月",
	"七月",
	"八月",
	"九月",
	"十月",
	"冬月",
	"腊月",
]);

const monthly = object<ZiweiTimingMonthlyView>({
	year: integer,
	month: integer,
	label: monthlyLabel,
	stem,
	branch,
	palaceIndex,
	palaceBranch: branch,
});

const badge = object<ZiweiTimingSihuaBadge>({
	source: literals<ZiweiTimingSihuaSource>()(["birth", "major", "yearly", "monthly"]),
	sihua,
	star: string,
	palaceIndex,
	branch,
});
const badges = array(badge);

/** The board finds each palace's 运限 names, 运曜 and 四化 by branch index. */
const timingLayer = object<ZiweiTimingLayerView>(
	{
		majorPeriod: nullable(
			object<NonNullable<ZiweiTimingLayerView["majorPeriod"]>>({
				period: integer,
				palaceIndex,
				branch,
				stem,
				palaceName,
				startAge: integer,
				endAge: integer,
				startYear: integer,
				endYear: integer,
			}),
		),
		yearly: nullable(
			object<NonNullable<ZiweiTimingLayerView["yearly"]>>({
				year: integer,
				stem,
				branch,
				age: integer,
				palaceIndex,
				minorPeriodPalaceIndex: palaceIndex,
				minorPeriodBranch: branch,
				majorPeriodPalaceIndex: nullable(palaceIndex),
				majorPeriodBranch: nullable(branch),
				douJunPalaceIndex: palaceIndex,
				douJunBranch: branch,
			}),
		),
		monthly: nullable(monthly),
		months: array(monthly),
		sihuaBySource: object<ZiweiTimingLayerView["sihuaBySource"]>({
			birth: badges,
			major: badges,
			yearly: badges,
			monthly: badges,
		}),
		palaces: array(
			object<ZiweiTimingPalaceView>({
				branchIndex: palaceIndex,
				branch,
				majorLabel: nullable(
					literals<ZiweiMajorPeriodPalaceLabel>()([
						"大命",
						"大兄",
						"大妻",
						"大子",
						"大财",
						"大疾",
						"大迁",
						"大友",
						"大官",
						"大田",
						"大福",
						"大父",
					]),
				),
				yearlyLabel: nullable(
					literals<ZiweiYearlyPalaceLabel>()([
						"年命",
						"年兄",
						"年妻",
						"年子",
						"年财",
						"年疾",
						"年迁",
						"年友",
						"年官",
						"年田",
						"年福",
						"年父",
					]),
				),
				minorLabel: nullable(
					literals<ZiweiMinorPeriodPalaceLabel>()([
						"小限",
						"小兄",
						"小妻",
						"小子",
						"小财",
						"小疾",
						"小迁",
						"小友",
						"小官",
						"小田",
						"小福",
						"小父",
					]),
				),
				monthlyLabel: nullable(monthlyLabel),
				supportStars: array(
					object<ZiweiTimingPalaceView["supportStars"][number]>({
						source: literals<ZiweiTimingSupportStarSource>()(["major", "yearly"]),
						name: string,
						star: literals<ZiweiSupportStar>()(["擎羊", "陀罗", "禄存", "红鸾", "天喜", "文昌", "文曲", "天魁", "天钺", "天马"]),
						palaceIndex,
						branch,
					}),
				),
				sihuaBadges: badges,
			}),
			12,
		),
	},
	(layer, path) => branchIdentities(layer.palaces, `${path}/palaces`),
);

/** The 四化 layer's network and flying 四化 are the selected palace's: the board marks its 三方四正 and flown stars. */
function sihuaSelection(sihua: ZiweiSihuaLayerView, selected: number | null, path: string): string | undefined {
	if (sihua.selectedPalaceIndex !== selected) return `${path}/selectedPalaceIndex: expected ${selected}`;
	const network = sihua.selectedNetwork;
	if (selected === null && network !== null) return `${path}/selectedNetwork: expected null, no palace is selected`;
	if (selected !== null && network === null) return `${path}/selectedNetwork: expected the network of palace ${selected}`;
	if (network !== null && network.palaceIndex !== selected) return `${path}/selectedNetwork/palaceIndex: expected ${selected}`;
	const flown = sihua.selectedFlyingSihua.findIndex((entry) => entry.sourcePalaceIndex !== selected);
	return flown === -1 ? undefined : `${path}/selectedFlyingSihua/${flown}/sourcePalaceIndex: expected ${selected}`;
}

/** `ZiweiBoard`: each layer is the one for `selectedPalaceIndex`. */
export const ziweiBoardSnapshot = object<ZiweiBoardSnapshot>(
	{
		board: boardView,
		center: centerView,
		selectedPalaceIndex: nullable(palaceIndex),
		sihua: nullable(sihuaLayer),
		sanhe: nullable(sanheLayer),
		timing: nullable(timingLayer),
	},
	(snapshot, path) => {
		const selected = snapshot.selectedPalaceIndex;
		if (snapshot.sihua !== null) {
			const error = sihuaSelection(snapshot.sihua, selected, `${path}/sihua`);
			if (error) return error;
		}
		if (snapshot.sanhe !== null && snapshot.sanhe.selectedPalaceIndex !== selected) {
			return `${path}/sanhe/selectedPalaceIndex: expected ${selected}`;
		}
		if (snapshot.sanhe !== null && snapshot.sanhe.network.palaceIndex !== selected) {
			return `${path}/sanhe/network/palaceIndex: expected ${selected}`;
		}
		return undefined;
	},
);

// Charts (this package's views; the host computes every number)

const nonNegative: Check<number> = (raw, path) =>
	number(raw, path) ?? ((raw as number) >= 0 ? undefined : `${path}: expected a number of at least 0`);
const positive: Check<number> = (raw, path) =>
	number(raw, path) ?? ((raw as number) > 0 ? undefined : `${path}: expected a number above 0`);

/** The first of `values` past `max`, the top of the plot's domain, which would draw it off the plot. */
function pastScale(values: readonly number[], max: number, at: (index: number) => string): string | undefined {
	const index = values.findIndex((value) => value > max);
	return index === -1 ? undefined : `${at(index)}: ${values[index]} is past the scale's max ${max}`;
}

/** `AbilityRadarChart`'s scale when `max` is left out. */
const RADAR_DEFAULT_MAX = 100;

/**
 * `FiveElementChart`: each of the five elements once (the chart would draw a left-out element as 0), and none past
 * `max` when given; without `max` the chart scales to the values.
 */
export const fiveElementDistribution = object<FiveElementDistributionView>(
	{
		version: literal(1),
		items: array(object<FiveElementDatum>({ element, value: nonNegative, label: optional(string) }), ELEMENTS.length),
		unit: optional(string),
		max: optional(positive),
	},
	(view, path) => {
		const seen = new Set<string>();
		const index = view.items.findIndex((item) => seen.size === seen.add(item.element).size);
		if (index !== -1) return `${path}/items/${index}/element: ${view.items[index]!.element} appears twice`;
		if (view.max === undefined) return undefined;
		return pastScale(view.items.map((item) => item.value), view.max, (i) => `${path}/items/${i}/value`);
	},
);

/**
 * `AbilityRadarChart`: distinct axis keys and series ids (the chart's keys for axes, lines and legend), one value per
 * axis in every series (the chart would draw a missing one as 0), and every value and ring within the scale.
 */
export const radarChart = object<RadarChartView>(
	{
		version: literal(1),
		axes: array(object<RadarAxisDatum>({ key: string, label: string, value: nonNegative })),
		max: optional(positive),
		rings: optional(array(positive)),
		primaryName: optional(string),
		series: optional(
			array(
				object<RadarComparisonSeries>({
					id: string,
					name: string,
					values: array(nonNegative),
					tone: optional(literals<RadarTone>()(["primary", "secondary", ...ELEMENTS])),
				}),
			),
		),
	},
	(view, path) => {
		const keys = new Set<string>();
		const axis = view.axes.findIndex((item) => keys.size === keys.add(item.key).size);
		if (axis !== -1) return `${path}/axes/${axis}/key: ${view.axes[axis]!.key} appears twice`;
		const all = view.series ?? [];
		const series = all.findIndex((item) => item.values.length !== view.axes.length);
		if (series !== -1) return `${path}/series/${series}/values: expected ${view.axes.length} values, one per axis`;
		const ids = new Set<string>();
		const id = all.findIndex((item) => ids.size === ids.add(item.id).size);
		if (id !== -1) return `${path}/series/${id}/id: ${all[id]!.id} appears twice`;
		const max = view.max ?? RADAR_DEFAULT_MAX;
		const axisValue = pastScale(view.axes.map((item) => item.value), max, (i) => `${path}/axes/${i}/value`);
		if (axisValue) return axisValue;
		for (const [index, item] of all.entries()) {
			const error = pastScale(item.values, max, (i) => `${path}/series/${index}/values/${i}`);
			if (error) return error;
		}
		return pastScale(view.rings ?? [], max, (i) => `${path}/rings/${i}`);
	},
);
