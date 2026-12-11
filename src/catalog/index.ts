/**
 * The domain adapters of mingli-ui's A2UI catalog `catalog/catalog.json` (ADR-068 D5), for gen-ui's Host: for each
 * Host-bound component, its closed snapshot validator, block state, evidence numbers and table projection.
 * Runs in Node, Bun and workerd: no NSH imports, and runtime imports only of `./*.ts`.
 */
import type { BaziPaipanSelection, BaziPaipanView } from "@iching/bazi/view";
import type { FiveElementDistributionView, RadarChartView } from "../charts/types";
import type { Check } from "./check.ts";
import {
	baziPaipanSelection,
	baziPaipanView,
	fiveElementDistribution,
	radarChart,
	type ZiweiBoardSnapshot,
	ziweiBoardSnapshot,
} from "./snapshots.ts";

export type { ZiweiBoardSnapshot } from "./snapshots.ts";

/** `catalogId` of `catalog/catalog.json`. */
export const MINGLI_CATALOG_ID = "astrozi-ai/mingli-ui/mingli/v1";

/** Each catalog component's bound snapshot. */
export interface MingliSnapshots {
	readonly BaziPillarTable: BaziPaipanSelection;
	readonly BaziFortuneTable: BaziPaipanView;
	readonly ZiweiBoard: ZiweiBoardSnapshot;
	readonly FiveElementChart: FiveElementDistributionView;
	readonly AbilityRadarChart: RadarChartView;
}

export type MingliComponent = keyof MingliSnapshots;

/** The state of a bound block, from its snapshot. */
export type MingliBlockStatus = "ready" | "partial" | "empty" | "degraded";

/** A number the block shows, as the Host's number comparator reads it. */
export interface EvidenceNumber {
	readonly value: number;
	readonly unit: "plain" | "percent" | "ratio";
}

/** A block's data as a table, for CSV export. Numbers stay numbers. */
export interface MingliTable {
	readonly columns: readonly string[];
	readonly rows: readonly (readonly (string | number | null)[])[];
}

/** One Host-bound component's adapter. Every function but `validateSnapshot` takes a snapshot that passed it. */
export interface MingliComponentAdapter<C extends MingliComponent> {
	validateSnapshot(raw: unknown): { readonly ok: true } | { readonly ok: false; readonly error: string };
	deriveStatus(snapshot: MingliSnapshots[C]): MingliBlockStatus;
	/** Every number at the component's declared evidence pointers. */
	extractEvidence(snapshot: MingliSnapshots[C]): readonly EvidenceNumber[];
	projectTable(snapshot: MingliSnapshots[C]): MingliTable;
}

/**
 * Each component's `com_aimpact_genui.evidence` in `catalog/catalog.json`, which is the authority; a catalog test
 * keeps the two equal. `*` selects every item of an array.
 */
export const MINGLI_EVIDENCE: { readonly [C in MingliComponent]: readonly string[] } = {
	BaziPillarTable: [
		"/year/year",
		"/year/age",
		"/qiyun/years",
		"/qiyun/months",
		"/qiyun/changeYearDigit",
		"/qiyun/changeMonth",
	],
	BaziFortuneTable: ["/fortune/dayun/*/startYear", "/fortune/dayun/*/startAge", "/years/*/year"],
	ZiweiBoard: [
		"/board/cells/*/majorPeriodAges/startAge",
		"/board/cells/*/majorPeriodAges/endAge",
		"/center/localClock/year",
		"/center/localClock/month",
		"/center/localClock/day",
		"/center/localClock/hour",
		"/center/localClock/minute",
	],
	FiveElementChart: ["/items/*/value"],
	AbilityRadarChart: ["/axes/*/value", "/series/*/values/*"],
};

/** The values one evidence pointer selects; `*` takes every item. */
function select(node: unknown, tokens: readonly string[]): unknown[] {
	if (tokens.length === 0) return [node];
	if (typeof node !== "object" || node === null) return [];
	const [token, ...rest] = tokens as [string, ...string[]];
	const record = node as Record<string, unknown>;
	const keys = token === "*" ? Object.keys(record) : Object.hasOwn(record, token) ? [token] : [];
	return keys.flatMap((key) => select(record[key], rest));
}

const tokensOf = (pointer: string) =>
	pointer
		.slice(1)
		.split("/")
		.map((token) => token.replace(/~1/g, "/").replace(/~0/g, "~"));

const PILLARS = [
	["liunian", "流年"],
	["dayun", "大运"],
	["year", "年柱"],
	["month", "月柱"],
	["day", "日柱"],
	["hour", "时柱"],
] as const;

const PROJECTIONS: { readonly [C in MingliComponent]: (snapshot: MingliSnapshots[C]) => MingliTable } = {
	BaziPillarTable: (selection) => ({
		columns: ["柱", "天干", "地支", "主星", "藏干", "星运", "旺衰", "纳音", "神煞"],
		rows: PILLARS.map(([key, label]) => {
			const column = selection.columns[key];
			return [
				label,
				column.stem,
				column.branch,
				column.mainStar,
				column.hiddenStems.map((hidden) => `${hidden.stem}${hidden.tenGod}`).join(" "),
				column.lifeStage,
				column.strength,
				column.naYin,
				selection.shenSha[key].join(" "),
			];
		}),
	}),
	BaziFortuneTable: (view) => ({
		columns: ["大运", "起运年", "起运岁", "止岁"],
		rows: view.fortune.dayun.map((dayun) => [`${dayun.stem}${dayun.branch}`, dayun.startYear, dayun.startAge, dayun.endAge]),
	}),
	ZiweiBoard: ({ board }) => ({
		columns: ["宫位", "干支", "主星", "辅星", "大限起岁", "大限止岁"],
		rows: board.cells.map((cell) => [
			cell.palaceName,
			`${cell.stem}${cell.branch}`,
			cell.stars.main.map((star) => `${star.name}${star.brightness}${star.birthSihua ?? ""}`).join(" "),
			cell.stars.auxiliary.map((star) => `${star.name}${star.brightness ?? ""}${star.birthSihua ?? ""}`).join(" "),
			cell.majorPeriodAges.startAge,
			cell.majorPeriodAges.endAge,
		]),
	}),
	FiveElementChart: (view) => ({
		columns: ["五行", view.unit ? `数值（${view.unit}）` : "数值", "标注"],
		rows: view.items.map((item) => [item.element, item.value, item.label ?? null]),
	}),
	AbilityRadarChart: (view) => ({
		columns: ["维度", view.primaryName ?? "数值", ...(view.series ?? []).map((series) => series.name)],
		rows: view.axes.map((axis, index) => [axis.label, axis.value, ...(view.series ?? []).map((series) => series.values[index]!)]),
	}),
};

const STATUS: { readonly [C in MingliComponent]?: (snapshot: MingliSnapshots[C]) => MingliBlockStatus } = {
	FiveElementChart: (view) => (view.items.every((item) => item.value === 0) ? "empty" : "ready"),
	AbilityRadarChart: (view) => (view.axes.length === 0 ? "empty" : "ready"),
};

const VALIDATORS: { readonly [C in MingliComponent]: Check<MingliSnapshots[C]> } = {
	BaziPillarTable: baziPaipanSelection,
	BaziFortuneTable: baziPaipanView,
	ZiweiBoard: ziweiBoardSnapshot,
	FiveElementChart: fiveElementDistribution,
	AbilityRadarChart: radarChart,
};

function adapter<C extends MingliComponent>(component: C): MingliComponentAdapter<C> {
	const validator = VALIDATORS[component] as Check<MingliSnapshots[C]>;
	const pointers = MINGLI_EVIDENCE[component].map(tokensOf);
	const status = STATUS[component] as ((snapshot: MingliSnapshots[C]) => MingliBlockStatus) | undefined;
	return Object.freeze({
		validateSnapshot(raw: unknown) {
			const error = validator(raw, "");
			return error === undefined ? ({ ok: true } as const) : ({ ok: false, error } as const);
		},
		deriveStatus: (snapshot: MingliSnapshots[C]) => status?.(snapshot) ?? "ready",
		extractEvidence(snapshot: MingliSnapshots[C]) {
			// A five-element distribution in "%" holds percentages.
			const unit = component === "FiveElementChart" && (snapshot as FiveElementDistributionView).unit === "%" ? "percent" : "plain";
			return pointers.flatMap((tokens) =>
				select(snapshot, tokens).flatMap((value) => (typeof value === "number" ? [{ value, unit } as const] : [])),
			);
		},
		projectTable: PROJECTIONS[component] as (snapshot: MingliSnapshots[C]) => MingliTable,
	});
}

/** The adapters of every Host-bound component of the catalog, by catalog component name. */
export const MINGLI_ADAPTERS: { readonly [C in MingliComponent]: MingliComponentAdapter<C> } = Object.freeze({
	BaziPillarTable: adapter("BaziPillarTable"),
	BaziFortuneTable: adapter("BaziFortuneTable"),
	ZiweiBoard: adapter("ZiweiBoard"),
	FiveElementChart: adapter("FiveElementChart"),
	AbilityRadarChart: adapter("AbilityRadarChart"),
});
