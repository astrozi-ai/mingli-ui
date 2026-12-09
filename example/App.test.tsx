import { describe, expect, open, test } from "nsh/test";

describe("八字排盘", () => {
	test("排盘表 shows the four pillars and the selected 流年", async () => {
		const app = await open("./App.tsx");
		await app.waitFor("id:bazi-pillar-table");
		for (const label of ["日期", "流年", "大运", "年柱", "月柱", "日柱", "时柱", "主星", "藏干", "纳音", "神煞", "起运"]) {
			expect(app.shows(`text:${label}`)).toBe(true);
		}
		expect(app.shows("text:日主")).toBe(true);
		await app.waitFor("text:流年 2026");
	});

	test("pressing a 流年 cell selects its year", async () => {
		const app = await open("./App.tsx");
		await app.waitFor("id:bazi-fortune-table");
		await app.press("label:流年 2025 乙巳");
		await app.waitFor("text:流年 2025");
		// The selection frame floats over the cell, so the 流年 row keeps the 大运 row's column edges.
		const index = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((cell) =>
			(app.accessibility(`id:bazi-fortune-cell-1-${cell}`)?.label ?? "").startsWith("流年 2025 "),
		);
		expect(index).toBeDefined();
		expect(app.shows(`id:bazi-fortune-active-1-${index}`)).toBe(true);
	});

	test("pressing a 大运 expands its decade into the 流年 row", async () => {
		const app = await open("./App.tsx");
		await app.waitFor("id:bazi-fortune-table");
		const firstDayun = app.accessibility("id:bazi-fortune-cell-0-1")?.label ?? "";
		expect(firstDayun.startsWith("大运 ")).toBe(true);
		const startYear = Number(firstDayun.split(" ")[1]);
		await app.press("id:bazi-fortune-cell-0-1");
		await app.waitFor(`text:流年 ${startYear}`);
		const firstLiunian = app.accessibility("id:bazi-fortune-cell-1-0")?.label ?? "";
		expect(firstLiunian.startsWith(`流年 ${startYear} `)).toBe(true);
	});

	test("流月 pager shows months 4 to 12 and back", async () => {
		const app = await open("./App.tsx");
		await app.waitFor("id:bazi-fortune-table");
		const firstMonth = app.accessibility("id:bazi-fortune-cell-2-0")?.label;
		await app.press("label:流月下一页");
		await app.waitFor("label:流月上一页");
		expect(app.accessibility("id:bazi-fortune-cell-2-0")?.label).not.toBe(firstMonth);
		await app.press("label:流月上一页");
		await app.waitFor("label:流月下一页");
		expect(app.accessibility("id:bazi-fortune-cell-2-0")?.label).toBe(firstMonth);
	});

	test("a term press reaches the host", async () => {
		const app = await open("./App.tsx");
		await app.waitFor("id:bazi-pillar-table");
		await app.press("text:日主");
		await app.waitFor("text:术语：日主（columnHeading）");
	});

	test("switching charts resets the table to the new chart", async () => {
		const app = await open("./App.tsx");
		await app.waitFor("id:bazi-fortune-table");
		await app.press("label:流月下一页");
		await app.press("2001 女");
		await app.waitFor("label:流月下一页");
		await app.waitFor("text:流年 2026");
	});
});

describe("通用图", () => {
	test("五行分布图 shows each element's value and share", async () => {
		const app = await open("./App.tsx");
		await app.waitFor("id:five-element-chart");
		expect(app.shows("text:五行分布")).toBe(true);
		expect(app.shows("id:five-element-item-木")).toBe(true);
		expect(app.shows("text:32分")).toBe(true);
		expect(app.shows("text:32% · Wood")).toBe(true);
		expect(app.accessibility("id:five-element-plot")?.label).toBe("五行分布图：木32分，火18分，土24分，金12分，水14分");
	});

	test("能力雷达图 shows the axes and the comparison legend", async () => {
		const app = await open("./App.tsx");
		await app.waitFor("id:ability-radar-chart");
		expect(app.shows("id:radar-axis-lead")).toBe(true);
		expect(app.shows("text:本人")).toBe(true);
		expect(app.shows("text:合作者")).toBe(true);
		expect(app.accessibility("id:ability-radar-plot")?.label?.startsWith("能力雷达图：管理 78/100")).toBe(true);
	});
});
