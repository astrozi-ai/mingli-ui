/**
 * 八字排盘表 (ported from AstroZi `@astrozi/ui/bazi` `BaziTableGrid`). Rows: 日期 header, 主星,
 * 天干, 地支, 藏干, 星运, 旺衰, 纳音, 神煞, 起运; columns: 流年, 大运, 年柱, 月柱, 日柱, 时柱.
 *
 * The host computes the selection (`selectBaziPaipanYear(view, year)` from `@iching/bazi/view`)
 * and passes it in: this package only reads view data.
 */
import type {
	BaziPaipanColumnKey,
	BaziPaipanHiddenStem,
	BaziPaipanPillarColumn,
	BaziPaipanSelection,
} from "@iching/bazi/view";
import { computed, Text, View } from "nsh";
import { MissingValue } from "../missing-value";
import { cellPress } from "../press";
import type { MingliTerm, MingliTermKind, MingliTermPress } from "../terms";
import { MingliText } from "../text";
import { MingliTheme, palette, withAlpha } from "../theme";
import type { ElementName } from "../view-types";

type TextCell = { kind: "text"; text: string; element: ElementName | null; term?: MingliTerm };
type GridCell =
	| TextCell
	| { kind: "hidden"; stems: BaziPaipanHiddenStem[] }
	| { kind: "shensha"; labels: string[] }
	| { kind: "merged" };
type GridRow = { label: string; cells: GridCell[] };

const COLUMN_ORDER: BaziPaipanColumnKey[] = ["liunian", "dayun", "year", "month", "day", "hour"];
const HEADER_LABELS = ["日期", "流年", "大运", "年柱", "月柱", "日柱", "时柱"];
const MERGED: GridCell = { kind: "merged" };
const SHENSHA_LIMIT = 4;
/** Every row index; the table's shape is fixed, only cell contents change with the selection. */
const ROW_INDEXES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const QIYUN_ROW = 9;
/** `PAIPAN_PLACEHOLDER` of `@iching/bazi/view`: a column with no pillar, such as 大运 before the first one. */
const PLACEHOLDER = "-";

function text(value: string, element: ElementName | null = null, kind?: MingliTermKind): GridCell {
	return { kind: "text", text: value, element, term: kind ? { kind, term: value } : undefined };
}

function heading(label: string): GridCell {
	return text(label, null, "rowHeading");
}

/** 主星 is the stem's 十神, except the day pillar's own "日主". */
function mainStar(value: string): GridCell {
	return text(value, null, value === "日主" ? "columnHeading" : "tenGod");
}

function columnRow(
	selection: BaziPaipanSelection,
	label: string,
	toCell: (column: BaziPaipanPillarColumn) => GridCell,
): GridRow {
	return {
		label,
		cells: [heading(label), ...COLUMN_ORDER.map((key) => toCell(selection.columns[key]))],
	};
}

function shenShaRow(selection: BaziPaipanSelection): GridRow {
	const cells = COLUMN_ORDER.map(
		(key): GridCell => ({ kind: "shensha", labels: selection.shenSha[key] }),
	);
	return { label: "神煞", cells: [heading("神煞"), ...cells] };
}

/** 起运 spans data columns 1–3 and 4–6. */
function qiyunRow(selection: BaziPaipanSelection): GridRow {
	const { ageText, changeText } = selection.qiyun;
	return {
		label: "起运",
		cells: [heading("起运"), text(ageText), MERGED, MERGED, text(changeText), MERGED, MERGED],
	};
}

/** The table's rows for one selected year; lookups only. */
export function buildBaziPillarRows(selection: BaziPaipanSelection): GridRow[] {
	return [
		{ label: "日期", cells: HEADER_LABELS.map((label) => text(label, null, "columnHeading")) },
		columnRow(selection, "主星", (column) => mainStar(column.mainStar)),
		columnRow(selection, "天干", (column) => text(column.stem, column.stemElement, "stem")),
		columnRow(selection, "地支", (column) => text(column.branch, column.branchElement, "branch")),
		columnRow(selection, "藏干", (column) => ({ kind: "hidden", stems: column.hiddenStems })),
		columnRow(selection, "星运", (column) => text(column.lifeStage, null, "lifeStage")),
		columnRow(selection, "旺衰", (column) => text(column.strength, null, "strength")),
		columnRow(selection, "纳音", (column) => text(column.naYin)),
		shenShaRow(selection),
		qiyunRow(selection),
	];
}

function textClassFor(rowIndex: number, rowHeading: boolean): string {
	// The heading column stays small, so 天干 / 地支 keep one line at phone width.
	if (rowHeading) return "text-[11px] leading-[14px]";
	if (rowIndex === 2 || rowIndex === 3) return "text-lg font-bold leading-6";
	if (rowIndex >= 5 && rowIndex <= 7) return "text-[11px] leading-[14px]";
	return "text-[11px] leading-[14px]";
}

/** What a term's cell needs to explain it: pressable only when the host takes this term. */
interface TermHandlers {
	onTermPress?: MingliTermPress;
	explainsTerm?: (term: MingliTerm) => boolean;
}

function isExplained(term: MingliTerm | undefined, { onTermPress, explainsTerm }: TermHandlers): boolean {
	return term !== undefined && onTermPress !== undefined && (explainsTerm?.(term) ?? true);
}

const TERM_HINT = "查看术语解释";

function HiddenStemLine(props: TermHandlers & { stem: () => BaziPaipanHiddenStem }) {
	const theme = MingliTheme();
	const say = MingliText();
	const term = (): MingliTerm => ({ kind: "tenGod", term: props.stem().tenGod });
	const pressable = () => isExplained(term(), props);
	return (
		<View
			class={`w-full flex-row items-center justify-center py-[3px] ${pressable() ? cellPress.class : ""}`}
			{...cellPress.host}
			role={pressable() ? "button" : undefined}
			accessibilityLabel={say(`${props.stem().stem} ${props.stem().tenGod}`)}
			accessibilityHint={pressable() ? say(TERM_HINT) : undefined}
			onPress={pressable() ? () => props.onTermPress?.(term()) : undefined}
		>
			<Text class="text-[11px] leading-[14px]" style={{ color: palette(theme).elements[props.stem().element] }}>
				{say(props.stem().stem)}
			</Text>
			<Text class="ml-0.5 text-[11px] leading-[14px] text-muted-foreground">{say(props.stem().tenGod)}</Text>
		</View>
	);
}

/** A missing value of the table: a host's `noValue` presentation when given, else the placeholder. */
type Missing = { noValue?: string; label: () => string; testID: string };

function HiddenStemCell(props: TermHandlers & { stems: () => BaziPaipanHiddenStem[]; missing: Missing }) {
	const say = MingliText();
	return (
		<View class="w-full items-center">
			<If
				when={props.stems().length > 0}
				else={
					props.missing.noValue === undefined ? (
						<Text class="text-[11px] text-foreground">-</Text>
					) : (
						<MissingValue noValue={props.missing.noValue} label={say(props.missing.label())} testID={props.missing.testID} />
					)
				}
			>
				<Each of={props.stems()} key={(stem) => `${stem.stem} ${stem.tenGod}`}>
					{(stem) => <HiddenStemLine stem={stem} onTermPress={props.onTermPress} explainsTerm={props.explainsTerm} />}
				</Each>
			</If>
		</View>
	);
}

function ShenShaCell(props: { labels: () => string[] }) {
	const say = MingliText();
	return (
		<View class="items-center gap-0.5">
			<Each of={props.labels().slice(0, SHENSHA_LIMIT)}>
				{(label) => <Text class="text-center text-[10px] leading-[13px] text-foreground">{say(label())}</Text>}
			</Each>
		</View>
	);
}

function TextCellView(props: { cell: () => TextCell; rowIndex: number; isHeading: boolean; rowHeading: boolean }) {
	const theme = MingliTheme();
	const say = MingliText();
	const color = () => {
		const element = props.cell().element;
		return element ? palette(theme).elements[element] : undefined;
	};
	return (
		<Text
			class={`text-center text-foreground ${textClassFor(props.rowIndex, props.rowHeading)} ${props.isHeading ? "font-semibold" : ""}`}
			style={{ color: color() }}
		>
			{say(props.cell().text)}
		</Text>
	);
}

function cellSurface(rowIndex: number, cellIndex: number): string {
	if (rowIndex === 0) return "bg-muted";
	return cellIndex === 0 ? "bg-muted/50" : "bg-card";
}

function Cell(
	props: TermHandlers & { cell: () => GridCell; rowIndex: number; cellIndex: number; span: number; missing: Missing },
) {
	const theme = MingliTheme();
	const say = MingliText();
	const tint = () => {
		const cell = props.cell();
		if (cell.kind !== "text" || !cell.element) return undefined;
		const colors = palette(theme);
		return withAlpha(colors.elements[cell.element], colors.tint);
	};
	const kind = computed(() => props.cell().kind);
	const missing = () => {
		const cell = props.cell();
		return props.missing.noValue !== undefined && cell.kind === "text" && cell.text === PLACEHOLDER;
	};
	const term = () => {
		const cell = props.cell();
		return cell.kind === "text" && !missing() ? cell.term : undefined;
	};
	const pressable = () => isExplained(term(), props);
	const isHeading = props.rowIndex === 0 || props.cellIndex === 0;
	const last = props.cellIndex + props.span >= HEADER_LABELS.length;
	const width = props.cellIndex === 0 ? "10%" : undefined;
	/** A heading says its own name; another term is said with the column and the row it stands in. */
	const spoken = () => say(isHeading ? (term()?.term ?? "") : `${props.missing.label()} ${term()?.term ?? ""}`);
	return (
		<View
			class={`items-center justify-center min-h-[30px] px-0.5 py-1 ${pressable() ? cellPress.class : ""} ${props.cellIndex === 0 ? "" : "basis-0"} ${last ? "" : "border-r border-border"} ${cellSurface(props.rowIndex, props.cellIndex)}`}
			style={{ width, minWidth: props.cellIndex === 0 ? 36 : undefined, flexGrow: props.cellIndex === 0 ? 0 : props.span, backgroundColor: tint() }}
			{...cellPress.host}
			role={pressable() ? "button" : undefined}
			accessibilityLabel={pressable() ? spoken() : undefined}
			accessibilityHint={pressable() ? say(TERM_HINT) : undefined}
			onPress={pressable() ? () => props.onTermPress?.(term()!) : undefined}
		>
			{kind() === "hidden" ? (
				<HiddenStemCell
					stems={() => (props.cell() as Extract<GridCell, { kind: "hidden" }>).stems}
					onTermPress={props.onTermPress}
					explainsTerm={props.explainsTerm}
					missing={props.missing}
				/>
			) : kind() === "shensha" ? (
				<ShenShaCell labels={() => (props.cell() as Extract<GridCell, { kind: "shensha" }>).labels} />
			) : missing() ? (
				<MissingValue noValue={props.missing.noValue!} label={say(props.missing.label())} testID={props.missing.testID} />
			) : (
				<TextCellView
					cell={() => props.cell() as TextCell}
					rowIndex={props.rowIndex}
					isHeading={isHeading}
					rowHeading={props.cellIndex === 0}
				/>
			)}
		</View>
	);
}

/** The cells a row draws: the 起运 row draws two cells of three columns each. */
function rowCellIndexes(rowIndex: number): { cellIndex: number; span: number }[] {
	if (rowIndex === QIYUN_ROW) {
		return [
			{ cellIndex: 0, span: 1 },
			{ cellIndex: 1, span: 3 },
			{ cellIndex: 4, span: 3 },
		];
	}
	return HEADER_LABELS.map((_, cellIndex) => ({ cellIndex, span: 1 }));
}

export interface BaziPillarTableProps {
	/** The selected year's columns: `selectBaziPaipanYear(view, year)` from `@iching/bazi/view`. */
	selection: BaziPaipanSelection;
	/** Called when a term (天干, 地支, 十神, 星运, 旺衰, a heading) is pressed. */
	onTermPress?: MingliTermPress;
	/** Which terms the host can explain; the others are not pressable. Left out, every term is. */
	explainsTerm?: (term: MingliTerm) => boolean;
	/**
	 * A column with no pillar draws blank, and screen readers hear `noValue`. Left out, it draws the view's
	 * placeholder `-`.
	 */
	noValue?: string;
	class?: string;
}

/** 八字排盘表. Cells stay Chinese; a term's whole cell is pressable when the host explains it. */
export function BaziPillarTable(props: BaziPillarTableProps) {
	const say = MingliText();
	const rows = computed(() => buildBaziPillarRows(props.selection));
	return (
		<View
			class={`overflow-hidden rounded-(--radius) border border-border bg-card ${props.class ?? ""}`}
			accessibilityLabel={say("八字排盘表")}
			testID="bazi-pillar-table"
		>
			{ROW_INDEXES.map((rowIndex) => (
				<View
					class={`flex-row ${rowIndex === QIYUN_ROW ? "" : "border-b border-border"}`}
					testID={`bazi-pillar-row-${rowIndex}`}
				>
					{rowCellIndexes(rowIndex).map(({ cellIndex, span }) => (
						<Cell
							cell={() => rows()[rowIndex]!.cells[cellIndex]!}
							rowIndex={rowIndex}
							cellIndex={cellIndex}
							span={span}
							onTermPress={props.onTermPress}
							explainsTerm={props.explainsTerm}
							missing={{
								noValue: props.noValue,
								label: () => `${HEADER_LABELS[cellIndex]}${rows()[rowIndex]!.label}`,
								testID: `bazi-pillar-missing-${rowIndex}-${cellIndex}`,
							}}
						/>
					))}
				</View>
			))}
		</View>
	);
}
