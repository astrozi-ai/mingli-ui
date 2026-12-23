import type { ZiweiBoardView } from "@iching/ziwei/view";
import { type App, describe, expect, open, test } from "nsh/test";
import ziwei from "./fixtures/ziwei-1990-male.json";

const PHONE = { platform: "ios", width: 390, height: 844 } as const;
const PALACES = (ziwei.board as unknown as ZiweiBoardView).cells;
const CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

async function openHost(options = {}): Promise<App> {
	const app = await open("./HostOptions.tsx", { ...PHONE, ...options });
	await app.waitFor("id:ziwei-palace-子");
	return app;
}

const labelOf = (app: App, id: string) => app.accessibility(`id:${id}`)?.label ?? "";

describe("another script", () => {
	test("every word drawn or read aloud goes through the host's conversion, and terms are reported as the view has them", async () => {
		const app = await openHost();
		expect(app.shows("text:大运")).toBe(true);
		await app.press("id:traditional");
		await app.waitFor("text:大運");
		const drawn = app.texts().join("");
		for (const simplified of ["长", "财", "岁", "运", "惊", "蛰", "阳", "迁", "时"]) expect(drawn).not.toContain(simplified);
		expect(labelOf(app, "ziwei-palace-子")).toContain("歲");
		expect(labelOf(app, "bazi-fortune-cell-2-1")).toContain("驚蟄");
		await app.press("text:正財 >> nth=0");
		expect(app.shows("text:pressed 正财")).toBe(true);
	});
});

describe("the host's glossary", () => {
	test("only the terms it explains are buttons, and the whole cell takes the press", async () => {
		const app = await openHost();
		await app.press("label:日柱主星 日主");
		expect(app.shows("text:pressed 日主")).toBe(true);
		expect(app.count("label:日柱天干 庚")).toBe(0);
	});
});

describe("years given a decade at a time", () => {
	test("the paging stays while the view changes with the year", async () => {
		const app = await openHost();
		await app.press("label:大运下一页");
		await app.waitFor("label:大运上一页");
		const last = labelOf(app, "bazi-fortune-cell-0-8");
		expect(last.startsWith("大运 ")).toBe(true);
		await app.press("id:bazi-fortune-cell-0-8");
		expect(app.shows("label:大运上一页")).toBe(true);
		expect(app.accessibility("id:bazi-fortune-cell-0-8")?.selected).toBe(true);
		const start = Number(last.split(" ")[1]);
		expect(labelOf(app, "bazi-fortune-cell-1-0").startsWith(`流年 ${start} `)).toBe(true);
	});

	test("every 大运 and the 小运 can be opened", async () => {
		const app = await openHost();
		for (const cell of CELLS.slice(1, 9)) {
			await app.press(`id:bazi-fortune-cell-0-${cell}`);
			expect(app.accessibility(`id:bazi-fortune-cell-0-${cell}`)?.selected).toBe(true);
		}
		await app.press("id:bazi-fortune-cell-0-0");
		expect(labelOf(app, "bazi-fortune-cell-1-0").startsWith("流年 1990 ")).toBe(true);
	});
});

describe("this month's 流月", () => {
	test("is marked in its own year and in no other", async () => {
		const app = await openHost();
		const marked = () => CELLS.filter((cell) => app.accessibility(`id:bazi-fortune-cell-2-${cell}`)?.selected);
		// The view's reference is the twelfth 流月 of 2026.
		await app.press("label:流月下一页");
		expect(marked()).toEqual([8]);
		await app.press("label:流年 2025 乙巳");
		await app.press("label:流月下一页");
		expect(marked()).toEqual([]);
	});
});

describe("a phone's 紫微 board", () => {
	/** The text size a system set to its largest asks for. */
	for (const fontScale of [1, 2]) {
		for (const mode of ["三合", "四化"]) {
			test(`no star is cut off or runs into the foot (${mode}, text ×${fontScale})`, async () => {
				const app = await openHost({ fontScale });
				if (mode === "四化") await app.press("id:mode");
				for (const { branch, stars } of PALACES) {
					const bottomOf = (id: string) => app.layout(`id:${id}`)!.y + app.layout(`id:${id}`)!.height;
					const foot = app.layout(`id:ziwei-support-${branch}`) ?? app.layout(`id:ziwei-ages-${branch}`)!;
					expect(bottomOf(`ziwei-ages-${branch}`)).toBeLessThanOrEqual(bottomOf(`ziwei-palace-${branch}`));
					const { malefic, romance, adjective } = stars.minor;
					const shown = [...stars.main, ...stars.auxiliary, ...malefic, ...romance, ...(mode === "三合" ? adjective : [])];
					for (const { name } of shown) expect(bottomOf(`ziwei-star-${name}`)).toBeLessThanOrEqual(foot.y);
				}
			});
		}
	}

	test("with nothing pressed, 三合 is read from the layer's own palace; the host's notes show", async () => {
		const app = await openHost();
		for (const { branch } of PALACES) expect(app.accessibility(`id:ziwei-palace-${branch}`)?.selected).toBe(false);
		expect(app.shows("text:2026 37岁")).toBe(true);
		expect(labelOf(app, "ziwei-palace-子")).toContain("2026 37岁");
	});

	test("自化 has arrows on the 四化盘 alone", async () => {
		const app = await openHost();
		expect(app.count("id:ziwei-arrows")).toBe(0);
		await app.press("id:mode");
		expect(app.count("id:ziwei-arrows")).toBe(1);
	});
});
