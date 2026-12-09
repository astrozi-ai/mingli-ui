/**
 * 五行分布图 on `nsh/base/plot`. Draws the host's `FiveElementDistributionView` as it is;
 * computes no weights.
 */
import { signal, Text, View } from "nsh";
import { Bar, Grid, Plot, PlotAxis } from "nsh/base/plot";
import { chartPlotMotion } from "../motion";
import { MingliTheme, palette, withAlpha } from "../theme";
import type { ElementName } from "../view-types";
import { SectionCard } from "./SectionCard";
import { FIVE_ELEMENTS_ORDER, type FiveElementDatum, type FiveElementDistributionView } from "./types";

export interface FiveElementChartProps {
	data: FiveElementDistributionView;
	title?: string;
	subtitle?: string;
	/** Plot height in points; 180 when left out. */
	height?: number;
	/** The row of five values under the plot; shown unless false. */
	showLegend?: boolean;
	testID?: string;
}

interface Row {
	readonly element: ElementName;
	readonly value: number;
	readonly shareText: string;
}

const ELEMENT_EN: Record<ElementName, string> = { 木: "Wood", 火: "Fire", 土: "Earth", 金: "Metal", 水: "Water" };

function formatNumber(n: number): string {
	return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function FiveElementChart(props: FiveElementChartProps) {
	const theme = MingliTheme();
	const hoveredIndex = signal<number | null>(null);

	const rows = (): Row[] => {
		const byElement = new Map<ElementName, FiveElementDatum>();
		for (const item of props.data.items) byElement.set(item.element, item);
		const ordered = FIVE_ELEMENTS_ORDER.map((element) => {
			const found = byElement.get(element);
			return { element, value: found ? Math.max(0, found.value) : 0, label: found?.label };
		});
		const total = ordered.reduce((sum, item) => sum + item.value, 0);
		return ordered.map((item) => ({
			element: item.element,
			value: item.value,
			shareText: item.label ?? (total > 0 ? `${Math.round((item.value / total) * 100)}%` : "0%"),
		}));
	};

	const yMax = () => {
		if (props.data.max !== undefined && props.data.max > 0) return props.data.max;
		const peak = rows().reduce((m, r) => Math.max(m, r.value), 0);
		return peak > 0 ? Math.ceil(peak * 1.15) : 10;
	};
	const color = (element: ElementName) => palette(theme).elements[element];
	const unit = () => props.data.unit ?? "";
	const valueText = (row: Row) => `${formatNumber(row.value)}${unit()}`;
	const activeRow = () => {
		const index = hoveredIndex();
		return index === null ? null : (rows()[index] ?? null);
	};
	const summary = () => rows().map((r) => `${r.element}${valueText(r)}`).join("，");

	return (
		<SectionCard
			testID={props.testID ?? "five-element-chart"}
			title={props.title ?? "五行分布"}
			subtitle={props.subtitle}
			trailing={
				<If when={activeRow()}>
					{(row) => (
						<View
							testID="five-element-hover-readout"
							class="flex-row items-center gap-1.5 rounded-full border px-2.5 py-0.5"
							style={{
								backgroundColor: withAlpha(color(row().element), 0.1),
								borderColor: withAlpha(color(row().element), 0.4),
							}}
						>
							<Text class="text-xs font-semibold tabular-nums" style={{ color: color(row().element) }}>
								{`${row().element} ${valueText(row())} (${row().shareText})`}
							</Text>
						</View>
					)}
				</If>
			}
		>
			<View class="w-full pl-8 pr-2 pt-2 pb-6">
				<Plot
					testID="five-element-plot"
					data={rows()}
					xScale={{ type: "band", domain: [...FIVE_ELEMENTS_ORDER], paddingInner: 0.34, paddingOuter: 0.18 }}
					yScale={{ type: "linear", domain: [0, yMax()] }}
					colorScale={{ type: "ordinal", domain: [...FIVE_ELEMENTS_ORDER], range: FIVE_ELEMENTS_ORDER.map(color) }}
					motion={chartPlotMotion()}
					appearGeneration={1}
					accessibilityLabel={`五行分布图：${summary()}`}
					onHoverChange={({ index }) => hoveredIndex.set(index)}
					style={{ height: props.height ?? 180 }}
					class="w-full rounded-md"
				>
					<Grid ticks={4} class="stroke-border stroke-1" />
					<Bar
						value="value"
						color="element"
						cornerRadii={{ topLeft: 6, topRight: 6 }}
						stagger={0.22}
						inactiveOpacity={0.42}
						label={(d: Row) => valueText(d)}
						labelClass="pb-1 text-xs font-semibold tabular-nums text-foreground"
					/>
					<PlotAxis
						placement="left"
						ticks={4}
						format={(v) => formatNumber(v)}
						labelClass="pr-2 text-xs tabular-nums text-muted-foreground"
					/>
					<PlotAxis
						placement="bottom"
						format={(_v, index) => FIVE_ELEMENTS_ORDER[index] ?? ""}
						labelClass="pt-1.5 text-xs font-semibold text-foreground"
						lineClass="h-px bg-border"
					/>
				</Plot>
			</View>

			<If when={props.showLegend ?? true}>
				<View class="mt-2 w-full flex-row gap-1.5">
					<Each of={rows()} key={(r) => r.element}>
						{(row, index) => {
							const highlighted = () => hoveredIndex() === index();
							return (
								<View
									testID={`five-element-item-${row().element}`}
									class={`flex-1 items-center gap-0.5 rounded-md border px-1.5 py-2 ${highlighted() ? "" : "border-border bg-muted"}`}
									style={
										highlighted()
											? {
													backgroundColor: withAlpha(color(row().element), 0.1),
													borderColor: withAlpha(color(row().element), 0.4),
												}
											: undefined
									}
								>
									<View class="flex-row items-center gap-1">
										<View class="h-2 w-2 rounded-full" style={{ backgroundColor: color(row().element) }} />
										<Text class="text-xs font-bold" style={{ color: color(row().element) }}>
											{row().element}
										</Text>
									</View>
									<Text class="text-xs font-semibold tabular-nums text-foreground">{valueText(row())}</Text>
									<Text class="text-[10px] tabular-nums text-muted-foreground">
										{valueText(row()) === row().shareText
											? ELEMENT_EN[row().element]
											: `${row().shareText} · ${ELEMENT_EN[row().element]}`}
									</Text>
								</View>
							);
						}}
					</Each>
				</View>
			</If>
		</SectionCard>
	);
}
