/**
 * The 八字排盘 page body: 排盘表, then the 大运 / 流年 / 流月 table (the order AstroZi's
 * `BaziPaipanTab` uses). A press on a 大运, 流年 or 小运 cell asks the host to select its year;
 * the host then passes the new `selectedYear` and `selection`.
 */
import type { BaziPaipanSelection, BaziPaipanView } from "@iching/bazi/view";
import { type JSX, View } from "nsh";
import type { MingliTerm, MingliTermPress } from "../terms";
import { BaziFortuneTable, baziFortuneCellYear } from "./FortuneTable";
import { BaziPillarTable } from "./PillarTable";

export interface BaziPaipanProps {
	view: BaziPaipanView;
	/** The selected 流年. */
	selectedYear: number;
	/** `selectBaziPaipanYear(view, selectedYear)` from `@iching/bazi/view`. */
	selection: BaziPaipanSelection;
	/** A 大运, 流年 or 小运 cell was pressed: select this year. */
	onYearSelect: (year: number) => void;
	onTermPress?: MingliTermPress;
	/** Which terms the host can explain; left out, every term. */
	explainsTerm?: (term: MingliTerm) => boolean;
	/** What the fortune table's paging belongs to; see `BaziFortuneTableProps.chart`. */
	chart?: unknown;
	/** Host content above the 排盘表 (a summary of the person, for example). */
	header?: JSX.Element;
	/** Host content below the fortune table. */
	footer?: JSX.Element;
	class?: string;
}

export function BaziPaipan(props: BaziPaipanProps) {
	return (
		<View class={`gap-3 ${props.class ?? ""}`} testID="bazi-paipan">
			{props.header}
			<BaziPillarTable selection={props.selection} onTermPress={props.onTermPress} explainsTerm={props.explainsTerm} />
			<BaziFortuneTable
				view={props.view}
				chart={props.chart}
				selectedYear={props.selectedYear}
				onCellPress={(_row, _cell, cell) => {
					const year = baziFortuneCellYear(props.view, cell);
					if (year !== null) props.onYearSelect(year);
				}}
			/>
			{props.footer}
		</View>
	);
}
