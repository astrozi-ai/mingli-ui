/**
 * View contracts for the generic charts. The host supplies every number; the charts
 * compute no 五行 weights, scores or readings.
 */
import type { ElementName } from "../view-types";

export const FIVE_ELEMENTS_ORDER: readonly ElementName[] = ["木", "火", "土", "金", "水"];

export interface FiveElementDatum {
	readonly element: ElementName;
	/** A score, count or percentage the host computed. */
	readonly value: number;
	/** Text to show for the item's share instead of a computed percentage, such as "28%" or "3柱". */
	readonly label?: string;
}

export interface FiveElementDistributionView {
	readonly version: 1;
	readonly items: readonly FiveElementDatum[];
	/** Unit shown after values, such as "%", "分" or "柱". */
	readonly unit?: string;
	/** Upper bound of the value axis. */
	readonly max?: number;
}

export type RadarTone = "primary" | "secondary" | ElementName;

export interface RadarAxisDatum {
	readonly key: string;
	readonly label: string;
	/** The main series' score on this axis. */
	readonly value: number;
}

export interface RadarComparisonSeries {
	readonly id: string;
	readonly name: string;
	/** Scores in the order of `axes`. */
	readonly values: readonly number[];
	readonly tone?: RadarTone;
}

export interface RadarChartView {
	readonly version: 1;
	readonly axes: readonly RadarAxisDatum[];
	/** Top of the scale; 100 when left out. */
	readonly max?: number;
	/** Values of the guide rings; quarters of `max` when left out. */
	readonly rings?: readonly number[];
	/** Legend name of the main series, shown when there are comparison series. */
	readonly primaryName?: string;
	readonly series?: readonly RadarComparisonSeries[];
}
