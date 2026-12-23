/** The 自化 arrows over the whole 四化盘. */
import type { ZiweiBoardCell } from "@iching/ziwei/view";
import { Canvas, type CanvasRenderingContext2D } from "nsh";
import { type MingliSihua, MingliTheme, palette } from "../theme";
import {
	type ZiweiArrow,
	type ZiweiPoint,
	type ZiweiStarFrames,
	ziweiArrowHead,
	ziweiInwardArrows,
	ziweiOutwardArrows,
} from "./arrows";

function strokeLine(cx: CanvasRenderingContext2D, points: readonly ZiweiPoint[]): void {
	cx.beginPath();
	for (const [index, { x, y }] of points.entries()) {
		if (index === 0) cx.moveTo(x, y);
		else cx.lineTo(x, y);
	}
	cx.stroke();
}

function strokeArrow(cx: CanvasRenderingContext2D, arrow: ZiweiArrow, colors: Record<MingliSihua, string>): void {
	const tip = arrow.points.at(-1);
	const head = ziweiArrowHead(arrow.points);
	cx.strokeStyle = colors[arrow.sihua];
	cx.lineWidth = 1;
	cx.setLineDash(arrow.isDashed ? [8, 6] : []);
	strokeLine(cx, arrow.points);
	if (!tip || !head) return;
	cx.lineWidth = 2;
	cx.setLineDash([]);
	strokeLine(cx, [head[0], tip, head[1]]);
}

/** They say nothing the stars' own marks do not, so they take no touch and are not read aloud. */
export function ZiweiSihuaArrows(props: { cells: readonly ZiweiBoardCell[]; frames: ZiweiStarFrames }) {
	const theme = MingliTheme();
	return (
		<Canvas
			testID="ziwei-arrows"
			style={{ pointerEvents: "none", position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
			accessible={false}
			draw={(cx, size) => {
				const colors = palette(theme).ziwei.sihua;
				const { cells, frames } = props;
				for (const arrow of [...ziweiInwardArrows(cells, size), ...ziweiOutwardArrows(cells, frames, size)]) {
					strokeArrow(cx, arrow, colors);
				}
			}}
		/>
	);
}
