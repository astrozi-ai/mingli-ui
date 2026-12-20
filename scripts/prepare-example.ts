/**
 * Prepares the example app after a bump of `@iching/*`: run `bun scripts/prepare-example.ts`.
 *
 * - `example/fixtures/*.json`: views of synthetic births (no real person's data). For 紫微 the
 *   fixture holds the board, the center and, because the example has no algorithm at run time,
 *   the 四化 and 三合 layers for each of the 12 selectable palaces and the 运限 layer for the
 *   reference year. A real host computes the layer for the palace the user pressed.
 * - `example/fixtures/catalog-snapshots.json`: one bound snapshot per component of `catalog/catalog.json`, from the
 *   first 八字 and 紫微 births above and the chart samples, for the gen-ui gallery and the catalog tests.
 * - `example/vendor/bazi-select.js`: `selectBaziPaipanYear` from `@iching/bazi/view`, bundled
 *   into one file, because an nsh app cannot import npm packages. A real host does the same, or
 *   gets the selection from its server.
 * - `example/vendor/calendar.js`: `monthsOf` and `shichenOf` from `@iching/core/calendar`, which the
 *   birth forms of `mingli-ui/input` take as their `calendar`, bundled the same way.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BasicChartCalculator } from "@iching/bazi";
import { type BaziPaipanView, buildBaziPaipanView, selectBaziPaipanYear } from "@iching/bazi/view";
import { calculateZiweiChart } from "@iching/ziwei";
import {
	ziweiBoardCenterView,
	ziweiBoardView,
	ziweiSanheLayerView,
	ziweiSihuaLayerView,
	ziweiTimingLayerView,
} from "@iching/ziwei/view";
import type { MingliSnapshots, ZiweiBoardSnapshot } from "../src/catalog/index.ts";
import { SAMPLE_FIVE_ELEMENTS, SAMPLE_RADAR } from "../example/charts-sample.ts";

const REFERENCE = { referenceYear: 2026, referenceMonth: 12 };

const BIRTHS = [
	{ name: "bazi-1990-male", year: 1990, month: 5, day: 15, hour: 9, minute: 30, gender: "male" as const },
	{ name: "bazi-2001-female", year: 2001, month: 11, day: 3, hour: 22, minute: 10, gender: "female" as const },
];

const example = join(dirname(fileURLToPath(import.meta.url)), "..", "example");
const out = join(example, "fixtures");
mkdirSync(out, { recursive: true });

const calculator = new BasicChartCalculator();
const baziViews: BaziPaipanView[] = [];
for (const { name, ...birth } of BIRTHS) {
	const chart = await calculator.calculateBasicChart(
		{
			...birth,
			utcOffsetMinutes: 480,
			standardOffsetMinutes: 480,
			trueSolarTimePolicy: "none",
			dayBoundaryRule: "zi-hour-23",
		},
		{ includeTenGods: true, includeMajorPeriods: true, includeNaYin: true, validateInput: true, majorPeriodCount: 12 },
	);
	const view = buildBaziPaipanView(chart, REFERENCE);
	baziViews.push(view);
	writeFileSync(join(out, `${name}.json`), `${JSON.stringify(view)}\n`);
	console.log(`${name}: ${view.yearRange.from}..${view.yearRange.to}, ${view.fortune.dayun.length} 大运`);
}

const ZIWEI_BIRTHS = [
	{ name: "ziwei-1990-male", year: 1990, month: 5, day: 15, hour: 9, minute: 30, gender: "male" as const },
	{ name: "ziwei-2001-female", year: 2001, month: 11, day: 3, hour: 22, minute: 10, gender: "female" as const },
];
const PALACE_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const ziweiBoards: ZiweiBoardSnapshot[] = [];

for (const { name, gender, ...clock } of ZIWEI_BIRTHS) {
	const chart = calculateZiweiChart({
		localClock: { ...clock, second: 0 },
		gender,
		conventions: { dayBoundaryRule: "zi-hour-23", leapMonthRule: "split-at-day-15" },
	});
	const board = ziweiBoardView(chart);
	const center = ziweiBoardCenterView(chart);
	const year = REFERENCE.referenceYear;
	const major = center.majorPeriods.find((period) => period.startYear <= year && year <= period.endYear) ?? null;
	const timing = ziweiTimingLayerView(chart, { majorPeriodPalaceIndex: major?.palaceIndex ?? null, year });
	const fixture = {
		board,
		center,
		sihua: PALACE_INDEXES.map((palaceIndex) => ziweiSihuaLayerView(chart, { palaceIndex })),
		sanhe: PALACE_INDEXES.map((palaceIndex) => ziweiSanheLayerView(chart, { palaceIndex })),
		timing,
	};
	writeFileSync(join(out, `${name}.json`), `${JSON.stringify(fixture)}\n`);
	const selected = center.lifePalaceIndex;
	ziweiBoards.push({ board, center, selectedPalaceIndex: selected, sihua: fixture.sihua[selected]!, sanhe: fixture.sanhe[selected]!, timing });
	console.log(`${name}: ${center.bureau.name}, 命宫 ${board.cells.find((cell) => cell.isLifePalace)?.branch}, 大限 ${major?.palaceName ?? "童限"}`);
}

const bazi = baziViews[0]!;
const snapshots: MingliSnapshots = {
	BaziPillarTable: selectBaziPaipanYear(bazi, bazi.reference.year),
	BaziFortuneTable: bazi,
	ZiweiBoard: ziweiBoards[0]!,
	FiveElementChart: SAMPLE_FIVE_ELEMENTS,
	AbilityRadarChart: SAMPLE_RADAR,
};
writeFileSync(join(out, "catalog-snapshots.json"), `${JSON.stringify(snapshots)}\n`);
console.log(`catalog-snapshots.json: ${Object.keys(snapshots).join(", ")}`);

/** Bundles `entry` into one file under example/vendor, because an nsh app cannot import npm packages. */
async function vendor(entry: string, out: string, what: string, from: string): Promise<void> {
	const built = await Bun.build({ entrypoints: [join(example, "..", "scripts", entry)], format: "esm", target: "browser" });
	if (!built.success) throw new AggregateError(built.logs, `bundling ${what} failed`);
	const [bundle] = built.outputs;
	if (!bundle) throw new Error(`bundling ${what} gave no output`);
	mkdirSync(join(example, "vendor"), { recursive: true });
	writeFileSync(join(example, "vendor", out), `// Generated by scripts/prepare-example.ts from ${from}; do not edit.\n${await bundle.text()}`);
	console.log(`vendor/${out}: ${bundle.size} bytes`);
}

await vendor("bazi-select-entry.ts", "bazi-select.js", "selectBaziPaipanYear", "@iching/bazi (MIT)");
await vendor("calendar-entry.ts", "calendar.js", "the birth-form calendar", "@iching/core (MIT)");
