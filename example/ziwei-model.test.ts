import { describe, expect, test } from "nsh/test";
import {
	buildZiweiPalaceModel,
	readableOn,
	ziweiBoardSize,
	ziweiCellAt,
	ziweiInwardArrows,
	ziweiOutwardArrows,
	ziweiStarFrameKey,
} from "mingli-ui/ziwei";
import type {
	ZiweiBoardView,
	ZiweiSanheLayerView,
	ZiweiSihuaLayerView,
	ZiweiTimingLayerView,
} from "@iching/ziwei/view";
import fixture from "./fixtures/ziwei-1990-male.json";

const board = fixture.board as unknown as ZiweiBoardView;
const sihua = fixture.sihua as unknown as ZiweiSihuaLayerView[];
const sanhe = fixture.sanhe as unknown as ZiweiSanheLayerView[];
const timing = fixture.timing as unknown as ZiweiTimingLayerView;
const LIFE = 0; // 子

function model(branchIndex: number, mode: "sihua" | "sanhe") {
	const cell = board.cells.find((candidate) => candidate.branchIndex === branchIndex)!;
	return buildZiweiPalaceModel(cell, {
		mode,
		selectedPalaceIndex: LIFE,
		sihua: sihua[LIFE],
		sanhe: sanhe[LIFE],
		timing,
	});
}

describe("紫微宫格模型", () => {
	test("grid positions find every palace and leave the center empty", () => {
		expect(ziweiCellAt(board.cells, 0, 0)?.branch).toBe("巳");
		expect(ziweiCellAt(board.cells, 3, 0)?.branch).toBe("寅");
		expect(ziweiCellAt(board.cells, 1, 1)).toBe(undefined);
	});

	test("三方四正 of the selected palace are related, in both modes", () => {
		const square = sihua[LIFE]!.selectedNetwork!.squarePalaceIndexes;
		for (const mode of ["sihua", "sanhe"] as const) {
			expect(model(LIFE, mode).relation).toBe("selected");
			for (const index of square.filter((index) => index !== LIFE)) {
				expect(model(index, mode).relation).toBe("related");
			}
		}
	});

	test("四化盘 marks the stars the selected palace's stem flies onto", () => {
		for (const entry of sihua[LIFE]!.selectedFlyingSihua) {
			const target = model(entry.targetPalaceIndex, "sihua");
			const star = [...target.main, ...target.auxiliary].find((chip) => chip.name === entry.star);
			expect(star?.flying).toBe(entry.sihua);
		}
	});

	test("四化盘 keeps 生年 and 自化 marks; 三合盘 turns them into 运限 tags", () => {
		const birth = fixture.center.birthYearSihua.lu; // 太阳禄
		const index = board.cells.find((cell) => cell.stars.main.some((star) => star.name === birth))!.branchIndex;
		const sihuaStar = model(index, "sihua").main.find((chip) => chip.name === birth)!;
		expect(sihuaStar.birthSihua).toBe("禄");
		const sanheStar = model(index, "sanhe").main.find((chip) => chip.name === birth)!;
		expect(sanheStar.birthSihua).toBe(null);
		expect(sanheStar.selfSihua.length).toBe(0);
		expect(sanheStar.timing.some((tag) => tag.source === "birth" && tag.sihua === "禄")).toBe(true);
	});

	test("杂曜, 十二神 rows and 运曜 only in 三合盘", () => {
		const si = model(5, "sihua");
		const san = model(5, "sanhe");
		expect(si.minor.length).toBe(0);
		expect(si.gods.length).toBe(0);
		expect(si.supportStars.length).toBe(0);
		expect(san.minor.map((chip) => chip.name)).toEqual(["破碎", "天伤"]);
		expect(san.gods).toEqual(["大耗", "病符", "亡神"]);
		expect(san.supportStars).toEqual(["大陀", "大曲", "大马", "年禄"]);
		expect(si.timingLabels).toEqual(["大福", "年兄", "小父"]);
		expect(si.month).toEqual({ label: "十月", isPicked: false });
	});
});

describe("紫微盘尺寸", () => {
	test("a phone gets the full width, taller than wide, with the compact scale", () => {
		expect(ziweiBoardSize(390, { width: 390, height: 844 })).toEqual({ width: 390, height: 600, compact: true });
		expect(ziweiBoardSize(360, { width: 360, height: 640 })).toEqual({ width: 360, height: 480, compact: true });
	});

	test("either grows when its fullest palace needs more", () => {
		expect(ziweiBoardSize(390, { width: 390, height: 844 }, 180.2).height).toBe(721);
		expect(ziweiBoardSize(720, { width: 1440, height: 900 }, 200).height).toBe(800);
	});

	test("a desktop half pane gets a square that fits the window", () => {
		expect(ziweiBoardSize(720, { width: 1440, height: 900 })).toEqual({ width: 720, height: 720, compact: false });
		expect(ziweiBoardSize(960, { width: 1920, height: 700 })).toEqual({ width: 676, height: 676, compact: false });
		expect(ziweiBoardSize(600, { width: 1200, height: 800 })).toEqual({ width: 600, height: 600, compact: false });
	});

	test("filled 四化 marks pick a text colour that reads on the fill", () => {
		expect(readableOn("#34D399")).toBe("#1A2242");
		expect(readableOn("#7C3AED")).toBe("#FFFFFF");
	});
});

describe("自化飞线", () => {
	const BOARD = { width: 400, height: 800 };

	test("向心自化 ends at the inner edge of its star's palace, one arrow for each mark", () => {
		const marks = board.cells.flatMap((cell) =>
			[...cell.stars.main, ...cell.stars.auxiliary].flatMap((star) => star.selfSihua.filter((mark) => mark.direction === "inward")),
		);
		const arrows = ziweiInwardArrows(board.cells, BOARD);
		expect(arrows.length).toBe(marks.length);
		expect(arrows.length).toBeGreaterThan(0);
		for (const { points, isDashed } of arrows) {
			expect(isDashed).toBe(true);
			expect(points.at(-1)!.x).toBeGreaterThan(90);
			expect(points.at(-1)!.x).toBeLessThan(310);
		}
	});

	test("离心自化 leaves from beside its star over the palace's outer edge, once the star is placed", () => {
		const cell = board.cells.find((item) => item.position.side === "top" && item.position.col === 1)!;
		const [star] = cell.stars.main;
		const outward = {
			...cell,
			stars: { ...cell.stars, main: [{ ...star!, selfSihua: [{ direction: "outward" as const, sihua: "禄" as const }] }], auxiliary: [] },
		};
		const frames = new Map([[ziweiStarFrameKey(cell.branchIndex, star!.name), { x: 10, y: 5, width: 14, height: 40 }]]);
		expect(ziweiOutwardArrows([outward], frames, BOARD)[0]!.points).toEqual([
			{ x: 108, y: 45 },
			{ x: 108, y: 2 },
		]);
		expect(ziweiOutwardArrows([outward], new Map(), BOARD)).toEqual([]);
	});
});
