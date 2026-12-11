import { describe, expect, open, test, type App } from "nsh/test";
import { checkBlockAppearance, checkMissingValue } from "../catalog/.gen-ui/testkit/render-checks.ts";
import { ITEMS, STRINGS } from "./gen-ui-items.ts";

type Scheme = "light" | "dark";
const block = (itemKey: string) => `id:a2ui-${itemKey}-blk`;

/** The mingli-ui component's own root inside each block. */
const CONTENT: Record<string, string> = {
	BaziPillarTable: "id:bazi-pillar-table",
	BaziFortuneTable: "id:bazi-fortune-table",
	ZiweiBoard: "id:ziwei-board",
	FiveElementChart: "id:five-element-chart",
	AbilityRadarChart: "id:ability-radar-chart",
};

async function openGallery(colorScheme: Scheme): Promise<App> {
	const app = await open("./GenUi.tsx", {
		width: 1000,
		height: 9000,
		colorScheme,
		host: { handlers: { tokens: null, diagnostic: null } },
	});
	await app.waitUntil(() => app.texts().some((t) => t.includes(STRINGS.blockFailed)));
	return app;
}

async function tokens(app: App) {
	const before = app.host.posts().length;
	await app.host.send("tokens");
	await app.waitUntil(() => app.host.posts().slice(before).some((p) => p.name === "tokens"));
	return app.host.posts().slice(before).findLast((p) => p.name === "tokens")!.data as Record<string, string>;
}

describe("mingli catalog through gen-ui's renderer", () => {
	test("every catalog component draws its bound snapshot", async () => {
		const app = await openGallery("light");
		expect(app.host.posts().filter((p) => p.name === "diagnostic")).toEqual([]);
		for (const [itemKey, item] of Object.entries(ITEMS)) {
			if (item.status === "failed") continue;
			await app.waitFor(`${block(itemKey)} >> ${CONTENT[item.component]}`);
		}
		// The model's `mode` reaches the board: 三合盘 alone draws 杂曜 such as 破碎.
		expect(app.shows(`${block("ziwei_sanhe")} >> id:ziwei-star-破碎`)).toBe(true);
		expect(app.shows(`${block("ziwei_sihua")} >> id:ziwei-star-破碎`)).toBe(false);
	});

	// A missing value draws blank with the app's noValue: the birth year's 大运 column has no pillar (its 天干 and
	// 藏干 cells), and 破碎 has no brightness. One app per value: the check reads every text on screen per value.
	for (const value of [
		`${block("pillars_birth_year")} >> id:bazi-pillar-missing-2-2`,
		`${block("pillars_birth_year")} >> id:bazi-pillar-missing-4-2`,
		`${block("ziwei_sanhe")} >> id:ziwei-star-破碎-brightness`,
	]) {
		test(`test kit: missing value ${value}`, async () => {
			const app = await openGallery("light");
			expect(checkMissingValue(app, value, STRINGS.noValue)).toEqual([]);
		});
	}

	for (const scheme of ["light", "dark"] as const) {
		test(`a model-written title draws as model text (${scheme})`, async () => {
			const app = await openGallery(scheme);
			const theme = await tokens(app);
			expect(theme.aiNarrativeForeground).not.toBe(theme.foreground);
			expect(app.spanStyle(`${block("pillars")} >> text:BaziPillarTable 标题`).color).toBe(theme.aiNarrativeForeground);
		});

		test(`test kit: failed and degraded blocks (${scheme})`, async () => {
			const app = await openGallery(scheme);
			const theme = await tokens(app);
			expect(
				checkBlockAppearance(app, {
					status: "failed",
					content: block("elements_failed"),
					state: `text:⚠ ${STRINGS.blockFailed}`,
					mutedForeground: theme.mutedForeground!,
					container: "id:block-failed-blk",
					muted: theme.muted!,
				}),
			).toEqual([]);
			expect(
				checkBlockAppearance(app, {
					status: "degraded",
					content: block("elements_degraded"),
					state: `text:◑ ${STRINGS.blockDegraded}`,
					mutedForeground: theme.mutedForeground!,
				}),
			).toEqual([]);
		});
	}
});
