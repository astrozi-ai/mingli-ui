/**
 * 紫微十二宫盘 in 四化盘 or 三合盘 mode. A square 4×4 board: 巳午未申 on top, 寅丑子亥 at the
 * bottom, 辰卯 on the left, 酉戌 on the right, and the 盘心 in the middle 2×2 (positions come
 * from `ZiweiBoardView`, not from this package).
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
import { computed, type JSX, View } from "nsh";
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
	/** Host content drawn in the 盘心 instead of the default center facts. */
	centerContent?: JSX.Element;
	class?: string;
}

export function ZiweiBoard(props: ZiweiBoardProps) {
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
		return <ZiweiPalaceCell model={model()} onPress={props.onPalaceSelect} onTermPress={props.onTermPress} />;
	};
	const edgeRow = (row: number) => (
		<View class="flex-1 flex-row">{[0, 1, 2, 3].map((col) => cellAt(row, col))}</View>
	);
	return (
		<View
			class={`w-full overflow-hidden rounded-(--radius) border border-border bg-card ${props.class ?? ""}`}
			style={{ aspectRatio: 1 }}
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
					{props.centerContent ?? <ZiweiBoardCenter center={props.center} onTermPress={props.onTermPress} />}
				</View>
				<View class="flex-1">
					{cellAt(1, 3)}
					{cellAt(2, 3)}
				</View>
			</View>
			{edgeRow(3)}
		</View>
	);
}
