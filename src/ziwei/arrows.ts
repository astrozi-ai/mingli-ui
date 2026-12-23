/**
 * Where the 自化 arrows of the 四化盘 run, as plain points (ported from AstroZi's mobile board): 向心自化 from
 * the opposite palace through the centre, 离心自化 from the star out over its palace's outer edge. The marks
 * themselves come from the view's `selfSihua`.
 */
import type {
	ZiweiBoardCell,
	ZiweiBoardCellPosition,
	ZiweiSelfSihuaMark,
	ZiweiSihua,
} from "@iching/ziwei/view";

export interface ZiweiPoint {
	x: number;
	y: number;
}

export interface ZiweiSize {
	width: number;
	height: number;
}

export interface ZiweiArrow {
	points: ZiweiPoint[];
	sihua: ZiweiSihua;
	/** 向心自化 is drawn dashed. */
	isDashed: boolean;
}

/** A star's frame inside its palace, by `ziweiStarFrameKey`. */
export type ZiweiStarFrames = ReadonlyMap<string, ZiweiPoint & ZiweiSize>;

export const ziweiStarFrameKey = (branchIndex: number, star: string) => `${branchIndex}:${star}`;

/** Arrows on one axis sit this far apart. */
const LANE = 4;
const EDGE = 2;
/** How far down a side palace an outgoing arrow turns to its edge. */
const TURN_AT = 3 / 5;

const cellSize = ({ width, height }: ZiweiSize): ZiweiSize => ({ width: width / 4, height: height / 4 });

/** The point of a palace nearest the centre: a corner, or the middle of its inner edge. */
function innerPoint({ row, col }: ZiweiBoardCellPosition, board: ZiweiSize): ZiweiPoint {
	const cell = cellSize(board);
	const along = (index: number) => (index === 0 ? 1 : index === 3 ? 3 : index + 0.5);
	return { x: along(col) * cell.width, y: along(row) * cell.height };
}

/** 0, 1, -1, 2, -2: the first arrow takes the axis, the next ones its two sides. */
const laneOf = (index: number) => Math.ceil(index / 2) * (index % 2 === 1 ? LANE : -LANE);

function shifted(from: ZiweiPoint, to: ZiweiPoint, by: number): ZiweiPoint[] {
	const length = Math.max(1, Math.hypot(to.x - from.x, to.y - from.y));
	const offset = { x: (-(to.y - from.y) / length) * by, y: ((to.x - from.x) / length) * by };
	return [from, to].map(({ x, y }) => ({ x: x + offset.x, y: y + offset.y }));
}

const selfSihuaOf = (cell: ZiweiBoardCell, direction: ZiweiSelfSihuaMark["direction"]) =>
	[...cell.stars.main, ...cell.stars.auxiliary].flatMap((star) =>
		star.selfSihua
			.filter((mark) => mark.direction === direction)
			.map(({ sihua }) => ({ star: star.name, sihua })),
	);

/** 向心自化: from the opposite palace, through the centre, to the palace of the star. */
export function ziweiInwardArrows(cells: readonly ZiweiBoardCell[], board: ZiweiSize): ZiweiArrow[] {
	const byBranch = new Map(cells.map((cell) => [cell.branchIndex, cell]));
	const lanes = new Map<number, number>();
	return cells.flatMap((cell) => {
		const opposite = byBranch.get((cell.branchIndex + 6) % 12);
		if (!opposite) return [];
		const axis = cell.branchIndex % 6;
		// The lane counts from a fixed end of the axis, so arrows of both directions keep apart.
		const side = cell.branchIndex < 6 ? 1 : -1;
		return selfSihuaOf(cell, "inward").map(({ sihua }) => {
			const index = lanes.get(axis) ?? 0;
			lanes.set(axis, index + 1);
			const from = innerPoint(opposite.position, board);
			const to = innerPoint(cell.position, board);
			return { points: shifted(from, to, laneOf(index) * side), sihua, isDashed: true };
		});
	});
}

/** From the star straight out over the top or bottom, or down and out to the side. */
function outwardPath(
	position: ZiweiBoardCellPosition,
	frame: ZiweiPoint & ZiweiSize,
	board: ZiweiSize,
	lane: number,
): ZiweiPoint[] {
	const cell = cellSize(board);
	const left = position.col * cell.width;
	const top = position.row * cell.height;
	// Beside the star, not through its name.
	const x = left + frame.x - EDGE;
	const start = { x, y: top + frame.y + frame.height };
	if (position.side === "top") return [start, { x, y: top + EDGE }];
	if (position.side === "bottom") return [start, { x, y: top + cell.height - EDGE }];
	const turn = { x, y: Math.max(start.y, top + cell.height * TURN_AT) + lane * LANE };
	const edge = position.side === "left" ? left + EDGE : left + cell.width - EDGE;
	return [start, turn, { x: edge, y: turn.y }];
}

/** 离心自化: from the star to the outer edge of its own palace; none for a star with no frame yet. */
export function ziweiOutwardArrows(
	cells: readonly ZiweiBoardCell[],
	frames: ZiweiStarFrames,
	board: ZiweiSize,
): ZiweiArrow[] {
	return cells.flatMap((cell) =>
		selfSihuaOf(cell, "outward").flatMap(({ star, sihua }, lane) => {
			const frame = frames.get(ziweiStarFrameKey(cell.branchIndex, star));
			if (!frame) return [];
			return [{ points: outwardPath(cell.position, frame, board, lane), sihua, isDashed: false }];
		}),
	);
}

const HEAD_LENGTH = 6;
const HEAD_ANGLE = Math.PI / 6;

/** The two ends of an arrow's head, whose tip is the last point. */
export function ziweiArrowHead(points: readonly ZiweiPoint[]): [ZiweiPoint, ZiweiPoint] | null {
	const [from, tip] = points.slice(-2);
	if (!from || !tip) return null;
	const angle = Math.atan2(tip.y - from.y, tip.x - from.x);
	const end = (turn: number) => ({
		x: tip.x - HEAD_LENGTH * Math.cos(angle + turn),
		y: tip.y - HEAD_LENGTH * Math.sin(angle + turn),
	});
	return [end(-HEAD_ANGLE), end(HEAD_ANGLE)];
}
