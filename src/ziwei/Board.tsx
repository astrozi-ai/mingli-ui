/**
 * 紫微十二宫盘 in 四化盘 or 三合盘 mode. A 4×4 board: 巳午未申 on top, 寅丑子亥 at the bottom,
 * 辰卯 on the left, 酉戌 on the right, and the 盘心 in the middle 2×2 (positions come from
 * `ZiweiBoardView`, not from this package).
 *
 * The board sizes itself to the width its host gives it:
 * - Narrow (a phone, under 520pt): the full width and taller than wide, 72% of the window's height
 *   kept between 480 and 600pt, so each 宫 has room for its stars stacked top to bottom.
 * - Wide (a desktop pane): a square no wider than 720pt and no taller than the window, centered.
 *   On a desktop the host is expected to give the board about half the window and keep the other
 *   half for its own work area (an agent conversation, notes).
 * Cells under 120pt wide use the compact type scale.
 *
 * Pressing a palace calls `onPalaceSelect(branchIndex)`; the host then computes the layer for that
 * palace (`ziweiSihuaLayerView(chart, { palaceIndex })` or `ziweiSanheLayerView(chart, { palaceIndex })`
 * from `@iching/ziwei/view`) and passes it back with `selectedPalaceIndex`.
 */
import type {
	ZiweiBoardCenterView,
	ZiweiBoardView,
	ZiweiSanheLayerView,
	ZiweiSihuaLayerView,
	ZiweiTimingLayerView,
} from "@iching/ziwei/view";
import { computed, type JSX, signal, View, windowSize } from "nsh";
import type { MingliTermPress } from "../terms";
import { ZiweiBoardCenter } from "./Center";
import { ZiweiPalaceCell } from "./PalaceCell";
import { buildZiweiPalaceModel, type ZiweiBoardMode, ziweiCellAt } from "./palace-model";

export interface ZiweiBoardProps {
	board: ZiweiBoardView;
	center: ZiweiBoardCenterView;
	mode: ZiweiBoardMode;
	/** The pressed palace's branch index (0 子 … 11 亥), or null. */
	selectedPalaceIndex: number | null;
	/** 四化盘: `ziweiSihuaLayerView(chart, { palaceIndex: selectedPalaceIndex })`. */
	sihua?: ZiweiSihuaLayerView | null;
	/** 三合盘: `ziweiSanheLayerView(chart, { palaceIndex: selectedPalaceIndex })`. */
	sanhe?: ZiweiSanheLayerView | null;
	/** `ziweiTimingLayerView(chart, …)` for the selected 大限 and 流年; adds 运限 names, 运曜 and 四化. */
	timing?: ZiweiTimingLayerView | null;
	onPalaceSelect?: (branchIndex: number) => void;
	onTermPress?: MingliTermPress;
	/** A star with no 庙旺 draws it blank, and screen readers hear `noValue`; left out, it draws nothing. */
	noValue?: string;
	/** Host content drawn in the 盘心 instead of the default center facts. */
	centerContent?: JSX.Element;
	class?: string;
}

/** The board's size for the width it is given and the window it is in. */
export interface ZiweiBoardSize {
	width: number;
	height: number;
	/** Cells under 120pt wide: the compact type scale. */
	compact: boolean;
}

const NARROW_BELOW = 520;
const MAX_SIDE = 720;
const COMPACT_CELL_BELOW = 120;

export function ziweiBoardSize(available: number, window: { width: number; height: number }): ZiweiBoardSize {
	if (available < NARROW_BELOW) {
		const height = Math.round(Math.min(600, Math.max(480, window.height * 0.72)));
		return { width: available, height: Math.max(height, available), compact: available / 4 < COMPACT_CELL_BELOW };
	}
	const side = Math.floor(Math.min(available, MAX_SIDE, Math.max(NARROW_BELOW, window.height - 24)));
	return { width: side, height: side, compact: side / 4 < COMPACT_CELL_BELOW };
}

export function ZiweiBoard(props: ZiweiBoardProps) {
	const available = signal<number | null>(null);
	const size = computed(() => {
		const width = available();
		return width === null ? null : ziweiBoardSize(width, windowSize());
	});
	const compact = () => size()?.compact ?? true;
	const cellAt = (row: number, col: number) => {
		const model = computed(() => {
			const cell = ziweiCellAt(props.board.cells, row, col);
			if (!cell) throw new Error(`ZiweiBoardView has no palace at row ${row}, col ${col}`);
			return buildZiweiPalaceModel(cell, {
				mode: props.mode,
				selectedPalaceIndex: props.selectedPalaceIndex,
				sihua: props.sihua,
				sanhe: props.sanhe,
				timing: props.timing,
			});
		});
		return (
			<ZiweiPalaceCell
				model={model()}
				compact={compact()}
				onPress={props.onPalaceSelect}
				onTermPress={props.onTermPress}
				noValue={props.noValue}
			/>
		);
	};
	const edgeRow = (row: number) => (
		<View class="flex-1 flex-row">{[0, 1, 2, 3].map((col) => cellAt(row, col))}</View>
	);
	return (
		<View
			class={`w-full items-center ${props.class ?? ""}`}
			onLayout={(event) => {
				const width = event.bounds.size.width;
				if (width > 0 && width !== available()) available.set(width);
			}}
		>
			<View
				class="overflow-hidden rounded-(--radius) border border-border bg-card"
				style={size() ? { width: size()!.width, height: size()!.height } : { width: "100%", aspectRatio: 1 }}
				accessibilityLabel={props.mode === "sihua" ? "紫微四化盘" : "紫微三合盘"}
				testID="ziwei-board"
			>
				{edgeRow(0)}
				<View class="flex-row" style={{ flexGrow: 2, flexBasis: 0 }}>
					<View class="flex-1">
						{cellAt(1, 0)}
						{cellAt(2, 0)}
					</View>
					<View class="border border-border" style={{ flexGrow: 2, flexBasis: 0 }}>
						{props.centerContent ?? (
							<ZiweiBoardCenter center={props.center} compact={compact()} onTermPress={props.onTermPress} />
						)}
					</View>
					<View class="flex-1">
						{cellAt(1, 3)}
						{cellAt(2, 3)}
					</View>
				</View>
				{edgeRow(3)}
			</View>
		</View>
	);
}
