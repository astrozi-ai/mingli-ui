/**
 * 大运 / 流年 / 流月 table (ported from AstroZi `@astrozi/ui/bazi` `BaziFortuneTable`). Paging
 * and expansion are local to the table and start over when the view changes; every cell comes
 * from `view` by lookup.
 */
import type { BaziPaipanView } from "@iching/bazi/view";
import { computed, signal, Text, View } from "nsh";
import { MingliTheme, palette } from "../theme";
import {
	BAZI_FORTUNE_INITIAL_STATE,
	type BaziFortuneCell,
	type BaziFortuneTableState,
	buildBaziFortuneRows,
	nextBaziFortuneState,
} from "./fortune-rows";

type Glyphs = BaziPaipanView["glyphs"];
type Glyph = Glyphs["stems"][keyof Glyphs["stems"]];
type CellOf<T extends BaziFortuneCell["type"]> = Extract<BaziFortuneCell, { type: T }>;
type GanZhiCell = { gan: string; zhi: string; isActive: boolean };

const ROW_LABELS = [
	{ top: "大", bottom: "运", name: "大运" },
	{ top: "流", bottom: "年", name: "流年" },
	{ top: "流", bottom: "月", name: "流月" },
];
const ROW_INDEXES = [0, 1, 2];
const CELL_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function glyphOf(glyphs: Glyphs, kind: keyof Glyphs, glyph: string): Glyph {
	const table: Readonly<Record<string, Glyph | undefined>> = glyphs[kind];
	const found = table[glyph];
	if (!found) throw new Error(`BaZi 排盘 view has no glyph entry for ${glyph}`);
	return found;
}

function mutedClass(isActive: boolean): string {
	return isActive ? "font-semibold text-primary" : "text-muted-foreground";
}

/** One 干 or 支 with its 十神; the active cell paints the glyph in the selection colour. */
function GlyphLine(props: {
	glyph: () => string;
	kind: keyof Glyphs;
	cell: () => GanZhiCell;
	glyphs: () => Glyphs;
	small?: boolean;
}) {
	const theme = MingliTheme();
	const entry = () => glyphOf(props.glyphs(), props.kind, props.glyph());
	return (
		<View class="flex-row items-baseline">
			<Text
				class={`${props.small ? "text-[9px] leading-[10px]" : "text-[10px] leading-[11px]"} font-semibold ${props.cell().isActive ? "text-primary" : ""}`}
				style={{ color: props.cell().isActive ? undefined : palette(theme).elements[entry().element] }}
			>
				{props.glyph()}
			</Text>
			<Text class={`ml-px ${props.small ? "text-[7px]" : "text-[8px]"} ${props.cell().isActive ? "text-primary" : "text-muted-foreground"}`}>
				{entry().tenGod}
			</Text>
		</View>
	);
}

function GanZhiLines(props: { cell: () => GanZhiCell; glyphs: () => Glyphs; small?: boolean }) {
	return (
		<View class="items-center">
			<GlyphLine kind="stems" glyph={() => props.cell().gan} cell={props.cell} glyphs={props.glyphs} small={props.small} />
			<GlyphLine kind="branches" glyph={() => props.cell().zhi} cell={props.cell} glyphs={props.glyphs} small={props.small} />
		</View>
	);
}

function DayunCell(props: { cell: () => CellOf<"dayun">; glyphs: () => Glyphs }) {
	return (
		<View class="items-center">
			<Text class={`text-[8px] leading-[9px] ${mutedClass(props.cell().isActive)}`}>{props.cell().year}</Text>
			<Text class={`mt-px text-[7px] leading-[8px] ${mutedClass(props.cell().isActive)}`}>{props.cell().age}岁</Text>
			<GanZhiLines cell={props.cell} glyphs={props.glyphs} />
		</View>
	);
}

function LiunianCell(props: { cell: () => CellOf<"liunian">; glyphs: () => Glyphs }) {
	return (
		<View class="items-center">
			<Text class={`text-[8px] leading-[9px] ${mutedClass(props.cell().isActive)}`}>{props.cell().year}</Text>
			<GanZhiLines cell={props.cell} glyphs={props.glyphs} />
		</View>
	);
}

function LiuyueCell(props: { cell: () => CellOf<"liyue_detail" | "liyue_simple">; glyphs: () => Glyphs }) {
	return (
		<View class="items-center">
			<Text class={`text-[8px] font-semibold leading-[9px] ${props.cell().isActive ? "text-primary" : "text-foreground"}`}>
				{props.cell().solarTerm}
			</Text>
			<Text class={`mt-px text-[7px] leading-[8px] ${mutedClass(props.cell().isActive)}`}>{props.cell().dateStr}</Text>
			<GanZhiLines cell={props.cell} glyphs={props.glyphs} small />
		</View>
	);
}

function XiaoyunCell(props: { cell: () => CellOf<"xiaoyun"> }) {
	return (
		<View class="items-center">
			<Text class={`text-[10px] font-semibold leading-[11px] ${props.cell().isActive ? "text-primary" : "text-muted-foreground"}`}>
				{props.cell().label}
			</Text>
			<Text class={`text-[9px] leading-[10px] ${mutedClass(props.cell().isActive)}`}>小运</Text>
		</View>
	);
}

function PagerCell(props: { back: boolean }) {
	return props.back ? (
		<Text class="text-base font-bold leading-none text-foreground">‹</Text>
	) : (
		<Text class="text-lg font-extrabold leading-none text-primary">›</Text>
	);
}

/** A pager or an empty cell has no 年份 to name; the others name what they show. */
function cellLabel(cell: BaziFortuneCell, rowName: string): string | undefined {
	switch (cell.type) {
		case "more":
		case "more_liyue":
			return `${rowName}下一页`;
		case "back":
		case "back_liyue":
			return `${rowName}上一页`;
		case "xiaoyun":
			return `${cell.label}小运`;
		case "dayun":
			return `大运 ${cell.year} ${cell.gan}${cell.zhi}`;
		case "liunian":
			return `流年 ${cell.year} ${cell.gan}${cell.zhi}`;
		case "liyue_detail":
		case "liyue_simple":
			return `流月 ${cell.solarTerm} ${cell.gan}${cell.zhi}`;
		default:
			return undefined;
	}
}

function FortuneCellView(props: {
	cell: () => BaziFortuneCell;
	glyphs: () => Glyphs;
	rowIndex: number;
	cellIndex: number;
	onPress: (rowIndex: number, cellIndex: number, cell: BaziFortuneCell) => void;
}) {
	const theme = MingliTheme();
	const type = computed(() => props.cell().type);
	const isActive = () => {
		const cell = props.cell();
		return "isActive" in cell && cell.isActive;
	};
	const isMore = () => type() === "more" || type() === "more_liyue";
	const rowName = ROW_LABELS[props.rowIndex]?.name ?? "流月";
	return (
		<View
			class={`h-[50px] min-w-0 flex-1 basis-0 items-center justify-center overflow-hidden px-px py-0.5 ${props.cellIndex === 9 ? "" : "border-r border-border"} ${isActive() ? "bg-primary/10" : isMore() ? "" : "bg-card"}`}
			style={{ backgroundColor: isMore() ? palette(theme).pager : undefined }}
			role={type() === "empty" ? undefined : "button"}
			accessibilityLabel={cellLabel(props.cell(), rowName)}
			accessibilityState={{ selected: isActive() }}
			testID={`bazi-fortune-cell-${props.rowIndex}-${props.cellIndex}`}
			onPress={() => {
				if (type() !== "empty") props.onPress(props.rowIndex, props.cellIndex, props.cell());
			}}
		>
			{/* The selection frame floats over the cell, so every row keeps the same column edges. */}
			<If when={isActive()}>
				<View
					class="border border-primary"
					style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}
					testID={`bazi-fortune-active-${props.rowIndex}-${props.cellIndex}`}
				/>
			</If>
			{type() === "dayun" ? (
				<DayunCell cell={props.cell as () => CellOf<"dayun">} glyphs={props.glyphs} />
			) : type() === "liunian" ? (
				<LiunianCell cell={props.cell as () => CellOf<"liunian">} glyphs={props.glyphs} />
			) : type() === "liyue_detail" || type() === "liyue_simple" ? (
				<LiuyueCell cell={props.cell as () => CellOf<"liyue_detail" | "liyue_simple">} glyphs={props.glyphs} />
			) : type() === "xiaoyun" ? (
				<XiaoyunCell cell={props.cell as () => CellOf<"xiaoyun">} />
			) : type() === "empty" ? null : (
				<PagerCell back={type() === "back" || type() === "back_liyue"} />
			)}
		</View>
	);
}

export interface BaziFortuneTableProps {
	view: BaziPaipanView;
	/** The year the table marks; usually the host's selected 流年. */
	selectedYear: number;
	/** Every press on a non-empty cell, after the table has updated its paging and expansion. */
	onCellPress?: (rowIndex: number, cellIndex: number, cell: BaziFortuneCell) => void;
	class?: string;
}

/** 大运 / 流年 / 流月 table. */
export function BaziFortuneTable(props: BaziFortuneTableProps) {
	// Paging and expansion belong to one view: a new chart starts from the initial state at once.
	const owned = signal<{ view: BaziPaipanView | null; state: BaziFortuneTableState }>({
		view: null,
		state: BAZI_FORTUNE_INITIAL_STATE,
	});
	const state = computed(() =>
		owned().view === props.view ? owned().state : BAZI_FORTUNE_INITIAL_STATE,
	);
	const rows = computed(() => buildBaziFortuneRows(props.view, props.selectedYear, state()));
	const glyphs = () => props.view.glyphs;
	const press = (rowIndex: number, cellIndex: number, cell: BaziFortuneCell) => {
		owned.set({ view: props.view, state: nextBaziFortuneState(state(), rowIndex, cell) });
		props.onCellPress?.(rowIndex, cellIndex, cell);
	};
	return (
		<View
			class={`overflow-hidden rounded-(--radius) border border-border bg-card ${props.class ?? ""}`}
			accessibilityLabel="大运流年流月表"
			testID="bazi-fortune-table"
		>
			{ROW_INDEXES.map((rowIndex) => (
				<View
					class={`h-[50px] flex-row ${rowIndex === 2 ? "" : "border-b border-border"}`}
					testID={`bazi-fortune-row-${rowIndex}`}
				>
					<View class="items-center justify-center border-r border-border bg-muted" style={{ width: "8%" }}>
						<Text class="text-[9px] font-semibold leading-[10px] text-foreground">{ROW_LABELS[rowIndex]!.top}</Text>
						<Text class="text-[9px] font-semibold leading-[10px] text-foreground">{ROW_LABELS[rowIndex]!.bottom}</Text>
					</View>
					{CELL_INDEXES.map((cellIndex) => (
						<FortuneCellView
							cell={() => rows()[rowIndex]![cellIndex]!}
							glyphs={glyphs}
							rowIndex={rowIndex}
							cellIndex={cellIndex}
							onPress={press}
						/>
					))}
				</View>
			))}
		</View>
	);
}

/** The year a fortune cell stands for: a 大运's first year, a 流年, a 小运's first year. */
export function baziFortuneCellYear(view: BaziPaipanView, cell: BaziFortuneCell): number | null {
	if (cell.type === "dayun" || cell.type === "liunian") return cell.year;
	if (cell.type === "xiaoyun") return view.birthYear + cell.age - 1;
	return null;
}
