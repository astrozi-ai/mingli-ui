// The mingli catalog against gen-ui at the commit catalog/gen-ui.json pins: the test kit's catalog and registration
// checks (ADR-068 D3.1), Host admission with the domain adapters, and the adapters themselves. Run
// `bun run prepare-example` and catalog/fetch-gen-ui.sh first.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { admitModelSubmission, registerCatalog, snapshotValidatorKey } from "../.gen-ui/src/host/index.ts";
import { checkPropNames, checkVisibleWhenCopy } from "../.gen-ui/testkit/catalog-checks.ts";
import { checkCatalogRegistration } from "../.gen-ui/testkit/registration.ts";
import { MINGLI_ADAPTERS, MINGLI_CATALOG_ID, MINGLI_EVIDENCE, type MingliComponent } from "../../src/catalog/index.ts";

const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const catalog = json("../catalog.json");
const standard = json("../.gen-ui/catalogs/standard/catalog.json");
const SNAPSHOTS: Record<MingliComponent, any> = json("../../example/fixtures/catalog-snapshots.json");
const COMPONENTS = Object.keys(MINGLI_ADAPTERS) as MingliComponent[];
const clone = <T>(value: T): T => structuredClone(value);

test("passes the test kit's catalog and registration checks", () => {
	assert.deepEqual(checkVisibleWhenCopy(catalog, json("../.gen-ui/schemas/visible-when.json")), []);
	assert.deepEqual(checkPropNames([standard, catalog]), []);
	assert.deepEqual(checkCatalogRegistration(catalog), []);
	assert.equal(catalog.catalogId, MINGLI_CATALOG_ID);
});

test("each catalog component has an adapter, and the adapter reads the declared evidence", () => {
	assert.deepEqual(Object.keys(catalog.components), COMPONENTS);
	const select = (node: any, [token, ...rest]: string[]): unknown[] =>
		token === undefined ? [node] : node && typeof node === "object" ? (token === "*" ? Object.values(node) : [node[token]]).flatMap((n) => select(n, rest)) : [];
	for (const name of COMPONENTS) {
		const declaration = catalog.components[name].metadata.extensions.com_aimpact_genui;
		assert.deepEqual(declaration.evidence, MINGLI_EVIDENCE[name], name);
		for (const pointer of declaration.evidence as string[]) {
			const numbers = select(SNAPSHOTS[name], pointer.slice(1).split("/")).filter((v) => typeof v === "number");
			assert.ok(numbers.length > 0, `${name} ${pointer} selects no number in the fixture`);
		}
	}
});

function admit(name: MingliComponent, snapshot: unknown, props: Record<string, unknown> = {}) {
	const registered = registerCatalog(catalog);
	assert.ok(registered.ok);
	return admitModelSubmission(
		{ components: [{ id: "root", component: name, snapshot: { "@path": "/bindings/data" }, ...props }], bindings: { data: { ref: "data" } } },
		{
			defaultCatalogId: MINGLI_CATALOG_ID,
			catalogs: new Map([[MINGLI_CATALOG_ID, registered.catalog]]),
			snapshotValidators: new Map([[snapshotValidatorKey(MINGLI_CATALOG_ID, name), MINGLI_ADAPTERS[name].validateSnapshot]]),
			presentation: "card",
			resolver: () => ({ ok: true, snapshotRoot: snapshot, sourceId: "tool" }),
			trustedSources: new Set(["tool"]),
			checkText: () => ({ ok: true }),
		},
	);
}

test("the Host admits every component with its fixture snapshot", () => {
	for (const name of COMPONENTS) {
		const result = admit(name, SNAPSHOTS[name], { title: "命盘", ...(name === "ZiweiBoard" ? { mode: "sanhe" } : {}) });
		assert.equal(result.ok, true, `${name}: ${JSON.stringify(!result.ok && result.errors)}`);
		assert.equal(MINGLI_ADAPTERS[name].deriveStatus(SNAPSHOTS[name]), "ready", name);
	}
});

type Case = readonly [label: string, change: (snapshot: any) => void, error: string];

/** Each case the component's validator does not reject with an error at `error`, after `change` to its fixture. */
function misses(name: MingliComponent, cases: readonly Case[]): string[] {
	return cases.flatMap(([label, change, error]) => {
		const snapshot = clone(SNAPSHOTS[name]);
		change(snapshot);
		const result = MINGLI_ADAPTERS[name].validateSnapshot(snapshot);
		return !result.ok && result.error.startsWith(error) ? [] : [`${name} ${label}: ${JSON.stringify(result)}`];
	});
}

test("a snapshot outside its view type is rejected", () => {
	const cases: [MingliComponent, (s: any) => void, string][] = [
		["BaziPillarTable", (s) => (s.year.note = "x"), "/year/note: unexpected key"],
		["BaziPillarTable", (s) => (s.columns.day.stem = "A"), "/columns/day/stem:"],
		["BaziFortuneTable", (s) => s.years.splice(3, 1), "/years: expected"],
		["ZiweiBoard", (s) => (s.sanhe = { ...s.sanhe, selectedPalaceIndex: (s.selectedPalaceIndex + 1) % 12 }), "/sanhe/selectedPalaceIndex: expected"],
		["ZiweiBoard", (s) => s.board.cells.pop(), "/board/cells: expected 12 items"],
		["FiveElementChart", (s) => (s.items[4] = { ...s.items[0] }), "/items/4/element:"],
		["AbilityRadarChart", (s) => s.series[0].values.pop(), "/series/0/values: expected"],
	];
	for (const [name, change, error] of cases) assert.deepEqual(misses(name, [[error, change, error]]), []);
	const admitted = admit("FiveElementChart", { ...SNAPSHOTS.FiveElementChart, items: SNAPSHOTS.FiveElementChart.items.slice(1) });
	assert.deepEqual(!admitted.ok && admitted.errors.map(({ code, pointer }) => ({ code, pointer })), [
		{ code: "snapshot_invalid", pointer: "/bindings/data" },
	]);
});

test("BaziFortuneTable rejects a view with a year or month that the table would look up outside the view", () => {
	const view = SNAPSHOTS.BaziFortuneTable;
	const { from, to } = view.yearRange;
	const cases: Case[] = [
		["reference year before the birth year", (s) => (s.reference.year = from - 1), "/reference/year:"],
		["reference year after the last year", (s) => (s.reference.year = to + 1), "/reference/year:"],
		["birth year before yearRange.from", (s) => ((s.birthYear = from - 1), (s.reference.year = from)), "/birthYear:"],
		["no major periods", (s) => (s.fortune.dayun = []), "/fortune/dayun: expected 12"],
		["first major period before birth", (s) => (s.fortune.firstDayunStartYear = from - 1), "/fortune/firstDayunStartYear:"],
		["years past the last major period", (s) => (s.yearRange.to = to + 1) && s.years.push({ ...s.years.at(-1), year: to + 1 }), "/yearRange/to:"],
		["first major period moved to yearRange.to", (s) => (s.fortune.dayun[0].startYear = to), "/fortune/dayun/0/startYear:"],
		["two major periods with one start age", (s) => (s.fortune.dayun[1].startAge = s.fortune.dayun[0].startAge), "/fortune/dayun/1/startAge:"],
		["last month of the reference year missing", (s) => s.years[view.reference.year - from].liuyue.pop(), `/years/${view.reference.year - from}/liuyue:`],
		["months out of order", (s) => s.years[0].liuyue.reverse(), "/years/0/liuyue/0/month:"],
	];
	assert.deepEqual(misses("BaziFortuneTable", cases), []);
});

test("ZiweiBoard rejects a board it cannot lay out, a layer for another palace, or a date it cannot name", () => {
	const other = (index: number) => (index + 1) % 12;
	const cases: Case[] = [
		["two palaces at one position", (s) => (s.board.cells[1].position = { ...s.board.cells[0].position }), "/board/cells/1/position:"],
		["a palace in the center", (s) => (s.board.cells[0].position = { ...s.board.cells[0].position, row: 1, col: 1 }), "/board/cells/0/position:"],
		["two palaces with one branch", (s) => Object.assign(s.board.cells[1], { branchIndex: s.board.cells[0].branchIndex, branch: s.board.cells[0].branch }), "/board/cells/1/branchIndex:"],
		["a palace branch that is not its index's", (s) => (s.board.cells[0].branch = s.board.cells[1].branch), "/board/cells/0/branch:"],
		["two timing palaces with one branch", (s) => Object.assign(s.timing.palaces[1], { branchIndex: s.timing.palaces[0].branchIndex, branch: s.timing.palaces[0].branch }), "/timing/palaces/1/branchIndex:"],
		["四化 network of another palace", (s) => (s.sihua.selectedNetwork.palaceIndex = other(s.selectedPalaceIndex)), "/sihua/selectedNetwork/palaceIndex:"],
		["no 四化 network for the selected palace", (s) => (s.sihua.selectedNetwork = null), "/sihua/selectedNetwork:"],
		["四化 network with no palace selected", (s) => ((s.selectedPalaceIndex = null), (s.sihua.selectedPalaceIndex = null), (s.sanhe = null)), "/sihua/selectedNetwork:"],
		["四化 flown from another palace", (s) => (s.sihua.selectedFlyingSihua[0].sourcePalaceIndex = other(s.selectedPalaceIndex)), "/sihua/selectedFlyingSihua/0/sourcePalaceIndex:"],
		["三合 network of another palace", (s) => (s.sanhe.network.palaceIndex = other(s.selectedPalaceIndex)), "/sanhe/network/palaceIndex:"],
		["civil month 13", (s) => (s.center.localClock.month = 13), "/center/localClock/month:"],
		["civil 29 February in a common year", (s) => Object.assign(s.center.localClock, { year: 1990, month: 2, day: 29 }), "/center/localClock/day:"],
		["civil hour 24", (s) => (s.center.localClock.hour = 24), "/center/localClock/hour:"],
		["civil minute 60", (s) => (s.center.localClock.minute = 60), "/center/localClock/minute:"],
		["lunar month 13", (s) => (s.center.lunar.month = 13), "/center/lunar/month:"],
		["lunar day 0", (s) => (s.center.lunar.day = 0), "/center/lunar/day:"],
		["lunar day 31", (s) => (s.center.lunar.day = 31), "/center/lunar/day:"],
	];
	assert.deepEqual(misses("ZiweiBoard", cases), []);
});

test("BaziPillarTable rejects 起运 numbers that its visible text does not show", () => {
	const cases: Case[] = [
		["qiyun.years 777 beside 7岁3个月", (s) => (s.qiyun.years = 777), "/qiyun/ageText:"],
		["qiyun.months beside 7岁3个月", (s) => (s.qiyun.months = 4), "/qiyun/ageText:"],
		["qiyun.changeYearDigit beside 逢7字年", (s) => (s.qiyun.changeYearDigit = 8), "/qiyun/changeText:"],
		["qiyun.changeMonth beside 8月换大运", (s) => (s.qiyun.changeMonth = 9), "/qiyun/changeText:"],
	];
	assert.deepEqual(misses("BaziPillarTable", cases), []);
});

test("a chart rejects a value past its scale and radar series that share an id", () => {
	assert.deepEqual(
		[
			...misses("FiveElementChart", [["max 1 under a value of 32", (s) => (s.max = 1), "/items/0/value:"]]),
			...misses("AbilityRadarChart", [
				["max 30 under an axis value of 78", (s) => (s.max = 30), "/axes/0/value:"],
				["an axis value past the default max 100", (s) => (delete s.max, (s.axes[0].value = 101)), "/axes/0/value:"],
				["a series value past max", (s) => (s.series[0].values[0] = 101), "/series/0/values/0:"],
				["a guide ring past max", (s) => (s.rings = [50, 150]), "/rings/1:"],
				["two series with one id", (s) => s.series.push({ ...s.series[0], name: "另一位", values: s.axes.map(() => 10) }), "/series/1/id:"],
			]),
		],
		[],
	);
});

test("a radar with no axes is empty, and five measured zeros are ready", () => {
	const zeros = clone(SNAPSHOTS.FiveElementChart);
	for (const item of zeros.items) item.value = 0;
	assert.equal(MINGLI_ADAPTERS.FiveElementChart.deriveStatus(zeros), "ready");
	assert.equal(MINGLI_ADAPTERS.AbilityRadarChart.deriveStatus({ version: 1, axes: [] }), "empty");
});

test("evidence and table projections keep the snapshot's numbers", () => {
	const five = SNAPSHOTS.FiveElementChart;
	assert.deepEqual(MINGLI_ADAPTERS.FiveElementChart.projectTable(five), {
		columns: ["五行", `数值（${five.unit}）`, "标注"],
		rows: five.items.map((item: any) => [item.element, item.value, null]),
	});
	assert.deepEqual(
		MINGLI_ADAPTERS.FiveElementChart.extractEvidence({ ...five, unit: "%" }),
		five.items.map((item: any) => ({ value: item.value, unit: "percent" })),
	);
	// The pillar table draws only the 起运 row's numbers, not the selected year or age.
	const { qiyun } = SNAPSHOTS.BaziPillarTable;
	assert.deepEqual(
		MINGLI_ADAPTERS.BaziPillarTable.extractEvidence(SNAPSHOTS.BaziPillarTable),
		[qiyun.years, qiyun.months, qiyun.changeYearDigit, qiyun.changeMonth].map((value) => ({ value, unit: "plain" })),
	);
	const fortune = MINGLI_ADAPTERS.BaziFortuneTable.projectTable(SNAPSHOTS.BaziFortuneTable);
	assert.deepEqual(fortune.rows[0], [
		`${SNAPSHOTS.BaziFortuneTable.fortune.dayun[0].stem}${SNAPSHOTS.BaziFortuneTable.fortune.dayun[0].branch}`,
		SNAPSHOTS.BaziFortuneTable.fortune.dayun[0].startYear,
		SNAPSHOTS.BaziFortuneTable.fortune.dayun[0].startAge,
		SNAPSHOTS.BaziFortuneTable.fortune.dayun[0].endAge,
	]);
});
