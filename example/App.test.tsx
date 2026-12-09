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
