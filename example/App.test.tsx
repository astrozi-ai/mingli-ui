import { type App, describe, expect, open, test } from "nsh/test";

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

describe("紫微排盘", () => {
	async function openZiwei() {
		const app = await open("./App.tsx");
		await app.press("label:紫微");
		await app.waitFor("id:ziwei-board");
		return app;
	}

	test("四化盘 shows the twelve palaces, the center and 命宫 selected", async () => {
		const app = await openZiwei();
		for (const branch of ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]) {
			expect(app.shows(`id:ziwei-palace-${branch}`)).toBe(true);
		}
		expect(app.shows("text:火六局")).toBe(true);
		// 生年四化 shows as one chip per star, so a narrow 盘心 wraps between stars, not inside one.
		expect(app.shows("text:庚：")).toBe(true);
		for (const chip of ["太阳禄", "武曲权", "太阴科", "天同忌"]) expect(app.shows(`text:${chip}`)).toBe(true);
		expect(app.accessibility("id:ziwei-palace-子")?.label?.startsWith("命宫 ")).toBe(true);
		await app.waitFor("text:选中 命宫");
	});

	test("pressing a palace selects it", async () => {
		const app = await openZiwei();
		await app.press("id:ziwei-palace-巳");
		await app.waitFor("text:选中 交友");
		expect(app.accessibility("id:ziwei-palace-巳")?.selected).toBe(true);
		expect(app.accessibility("id:ziwei-palace-子")?.selected).toBe(false);
	});

	test("三合盘 adds 杂曜, 十二神 rows and 运曜; 四化盘 hides them", async () => {
		const app = await openZiwei();
		expect(app.shows("id:ziwei-star-破碎")).toBe(false);
		expect(app.shows("id:ziwei-support-巳")).toBe(false);
		await app.press("label:三合盘");
		await app.waitFor("id:ziwei-star-破碎");
		expect(app.shows("id:ziwei-support-巳")).toBe(true);
		expect(app.shows("text:大耗")).toBe(true);
	});

	test("三合盘 shows 借星 on empty palaces", async () => {
		const app = await open("./App.tsx");
		await app.press("2001 女");
		await app.press("label:紫微");
		await app.press("label:三合盘");
		await app.waitFor("id:ziwei-borrowed-巳");
		expect(app.shows("id:ziwei-borrowed-申")).toBe(true);
	});

	test("a star press reaches the host as a term", async () => {
		const app = await openZiwei();
		await app.press("label:巨门");
		await app.waitFor("text:术语：巨门（star）");
	});
});

describe("八字排盘 noValue", () => {
	// The birth year's 大运 column has no pillar: its 天干 and 藏干 cells.
	const MISSING = ["id:bazi-pillar-missing-2-2", "id:bazi-pillar-missing-4-2"];
	const dashes = (app: App) => [2, 4].map((row) => app.shows(`id:bazi-pillar-row-${row} >> text:-`));
	const announced = (app: App) => MISSING.map((value) => app.accessibility(value)?.value ?? null);

	test("follows the prop without remounting", async () => {
		const app = await open("./NoValue.tsx");
		await app.waitFor("id:bazi-pillar-table");
		expect(dashes(app)).toEqual([false, false]);
		expect(announced(app)).toEqual(["无值", "无值"]);

		await app.host.send("noValue", null);
		expect(dashes(app)).toEqual([true, true]);
		expect(announced(app)).toEqual([null, null]);

		await app.host.send("noValue", "no value");
		expect(dashes(app)).toEqual([false, false]);
		expect(announced(app)).toEqual(["no value", "no value"]);

		await app.host.send("noValue", "无值");
		expect(dashes(app)).toEqual([false, false]);
		expect(announced(app)).toEqual(["无值", "无值"]);
	});
});

describe("出生信息输入", () => {
	const PHONE = { platform: "ios" } as const;
	const DESKTOP = { platform: "macos", width: 1100, height: 820 } as const;

	test("phone: the month wheel offers a leap month only in a year that has one", async () => {
		const app = await open("./App.tsx", PHONE);
		await app.press("label:输入");
		await app.waitFor("id:wheel-form");
		await app.press("label:闰月示例");
		await app.waitFor("label:月 闰四月");
		await app.press("label:年 2002");
		await app.waitUntil(() => app.count("label:月 闰四月") === 0);
		await app.press("label:年 2001");
		await app.waitFor("label:月 闰四月");
		await app.press("label:月 闰四月");
		await app.press("id:submit");
		await app.waitFor("text:chinese-lunar 2001-4闰-24 8:30");
	});

	test("phone: each hour wheel row names its 时辰", async () => {
		const app = await open("./App.tsx", PHONE);
		await app.press("label:输入");
		await app.waitFor("id:wheel-form");
		expect(app.shows("label:时 23子")).toBe(true);
		expect(app.shows("label:时 12午")).toBe(true);
	});

	test("desktop: a typed moment and Return submit it as 公历", async () => {
		const app = await open("./App.tsx", DESKTOP);
		await app.press("label:输入");
		await app.waitFor("id:field-moment");
		expect(app.count("id:wheel-form")).toBe(0);
		await app.type("id:field-moment", "1999-12-08 06:05");
		await app.submit("id:field-moment");
		await app.waitFor("text:gregorian 1999-12-8 6:5");
	});

	test("desktop: a moment that is not a date is refused, not guessed", async () => {
		const app = await open("./App.tsx", DESKTOP);
		await app.press("label:输入");
		await app.type("id:field-moment", "明年春天");
		await app.submit("id:field-moment");
		await app.waitFor("id:form-problem");
		expect(app.shows("id:submitted")).toBe(false);
	});

	test("desktop: 农历 offers its months as a list, the leap month included", async () => {
		const app = await open("./App.tsx", DESKTOP);
		await app.press("label:输入");
		await app.press("label:闰月示例");
		await app.waitFor("id:field-lunar-month");
		expect(app.texts()).toContain("闰四月");
		expect(app.texts()).toContain("辰时");
	});

	test("the header names the page", async () => {
		const app = await open("./App.tsx", DESKTOP);
		await app.press("label:输入");
		await app.waitFor("text:出生信息");
	});
});
