/**
 * 能力雷达图 on `nsh/base/plot`. Draws the host's `RadarChartView` as it is; computes no
 * scores or readings.
 */
import type { JSX, ViewStyle } from "nsh";
import { signal, Text, View } from "nsh";
import { Plot, RadialGrid, RadialLine } from "nsh/base/plot";
import { chartPlotMotion } from "../motion";
import { MingliTheme, palette, withAlpha } from "../theme";
import { SectionCard } from "./SectionCard";
import type { RadarAxisDatum, RadarChartView, RadarTone } from "./types";

export interface AbilityRadarChartProps {
	data: RadarChartView;
	title?: string;
	subtitle?: string;
	/** Side of the square plot in points; 240 when left out. */
	size?: number;
	/** The grid of axis scores under the radar; shown unless false. */
	showAxisList?: boolean;
	/** Shown at the right of the card's header. */
	trailing?: JSX.Element;
	testID?: string;
}

interface ToneStyle {
	readonly line: string;
	readonly lineStyle?: ViewStyle;
	readonly dot: string;
	readonly dotStyle?: ViewStyle;
	readonly swatch: string;
	readonly swatchStyle?: ViewStyle;
}

interface PolarLabel {
	readonly key: string;
	readonly label: string;
	readonly left: number;
	readonly top: number;
}

const LABEL_WIDTH = 64;
const LABEL_HEIGHT = 18;

function formatScore(n: number): string {
	return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function AbilityRadarChart(props: AbilityRadarChartProps) {
	const theme = MingliTheme();
	const hoveredIndex = signal<number | null>(null);

	const toneStyle = (tone: RadarTone): ToneStyle => {
		if (tone === "primary") {
			return {
				line: "stroke-primary fill-primary/15 stroke-2",
				dot: "h-2 w-2 rounded-full border border-card bg-primary",
				swatch: "bg-primary",
			};
		}
		if (tone === "secondary") {
			return {
				line: "stroke-chart-2 fill-chart-2/15 stroke-2",
				dot: "h-2 w-2 rounded-full border border-card bg-chart-2",
				swatch: "bg-chart-2",
			};
		}
		const color = palette(theme).elements[tone];
		return {
			line: "stroke-2",
			lineStyle: { stroke: color, fill: withAlpha(color, 0.2) },
			dot: "h-2 w-2 rounded-full border border-card",
			dotStyle: { backgroundColor: color },
			swatch: "",
			swatchStyle: { backgroundColor: color },
		};
	};

	const axes = (): readonly RadarAxisDatum[] => props.data.axes;
	const maxValue = () => props.data.max ?? 100;
	const rings = () => {
		if (props.data.rings && props.data.rings.length > 0) return [...props.data.rings];
		const m = maxValue();
		return [m * 0.25, m * 0.5, m * 0.75, m];
	};
	const size = () => props.size ?? 240;
	const extraSeries = () => props.data.series ?? [];
	const activeAxis = () => {
		const index = hoveredIndex();
		return index === null ? null : (axes()[index] ?? null);
	};

	/** Axis labels round the polygon, at `RadialLine`'s angles: 0 at 12 o'clock, clockwise. */
	const polarLabels = (): PolarLabel[] => {
		const list = axes();
		if (list.length === 0) return [];
		const center = size() / 2;
		const radius = size() * 0.43; // the polygon's outer radius is 70%, so 0.35 × size
		return list.map((axis, index) => {
			const theta = (index / list.length) * Math.PI * 2;
			return {
				key: axis.key,
				label: axis.label,
				left: Math.round(center + Math.sin(theta) * radius - LABEL_WIDTH / 2),
				top: Math.round(center - Math.cos(theta) * radius - LABEL_HEIGHT / 2),
			};
		});
	};

	const summary = () => axes().map((a) => `${a.label} ${formatScore(a.value)}/${maxValue()}`).join("，");

	return (
		<SectionCard
			testID={props.testID ?? "ability-radar-chart"}
			title={props.title ?? "能力雷达"}
			subtitle={props.subtitle}
			trailing={
				<View class="flex-row items-center gap-2">
					<If when={activeAxis()}>
						{(axis) => (
							<View
								testID="radar-hover-readout"
								class="flex-row items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5"
							>
								<Text class="text-xs font-semibold tabular-nums text-primary">
									{`${axis().label} ${formatScore(axis().value)} / ${maxValue()}`}
								</Text>
							</View>
						)}
					</If>
					<If when={Boolean(props.trailing)}>{props.trailing}</If>
				</View>
			}
		>
			<View style={{ height: size() }} class="relative w-full items-center justify-center">
				<View style={{ width: size(), height: size() }} class="relative">
					<Plot
						testID="ability-radar-plot"
						data={[...axes()]}
						yScale={{ type: "linear", domain: [0, maxValue()] }}
						motion={chartPlotMotion()}
						appearGeneration={1}
						accessibilityLabel={`能力雷达图：${summary()}`}
						onHoverChange={({ index }) => hoveredIndex.set(index)}
						class="h-full w-full rounded-md"
					>
						<RadialGrid rings={rings()} spokes outerRadius="70%" class="stroke-border stroke-1" />
						<RadialLine
							radius="value"
							closed
							dot
							outerRadius="70%"
							class={toneStyle("primary").line}
							dotClass={toneStyle("primary").dot}
							hoverDotClass="h-3 w-3 rounded-full border-2 border-card bg-primary"
						/>
						<Each of={extraSeries()} key={(s) => s.id}>
							{(series) => {
								const tone = () => toneStyle(series().tone ?? "secondary");
								return (
									<RadialLine
										radius={(_row: RadarAxisDatum, index: number) => series().values[index] ?? 0}
										closed
										dot
										outerRadius="70%"
										class={tone().line}
										style={tone().lineStyle}
										dotClass={tone().dot}
										dotStyle={tone().dotStyle}
										hoverDotClass="hidden"
									/>
								);
							}}
						</Each>
					</Plot>

					<Each of={polarLabels()} key={(item) => item.key}>
						{(item, index) => (
							<View
								style={{ position: "absolute", left: item().left, top: item().top, width: LABEL_WIDTH, height: LABEL_HEIGHT }}
								class="pointer-events-none items-center justify-center"
							>
								<Text
									class={`text-center text-xs ${hoveredIndex() === index() ? "font-bold text-primary" : "font-semibold text-foreground"}`}
								>
									{item().label}
								</Text>
							</View>
						)}
					</Each>
				</View>
			</View>

			<If when={extraSeries().length > 0}>
				<View class="mt-2 flex-row flex-wrap items-center justify-center gap-4">
					<View class="flex-row items-center gap-1.5">
						<View class="h-2.5 w-2.5 rounded-full bg-primary" />
						<Text class="text-xs font-medium text-foreground">{props.data.primaryName ?? "当前盘面"}</Text>
					</View>
					<Each of={extraSeries()} key={(s) => s.id}>
						{(series) => {
							const tone = () => toneStyle(series().tone ?? "secondary");
							return (
								<View class="flex-row items-center gap-1.5">
									<View class={`h-2.5 w-2.5 rounded-full ${tone().swatch}`} style={tone().swatchStyle} />
									<Text class="text-xs font-medium text-muted-foreground">{series().name}</Text>
								</View>
							);
						}}
					</Each>
				</View>
			</If>

			<If when={props.showAxisList ?? true}>
				<View class="mt-3 w-full flex-row flex-wrap gap-1.5">
					<Each of={axes()} key={(axis) => axis.key}>
						{(axis, index) => (
							<View
								testID={`radar-axis-${axis().key}`}
								class={`min-w-[30%] flex-1 flex-row items-center justify-between rounded-md border px-2.5 py-1.5 ${
									hoveredIndex() === index() ? "border-primary bg-primary/10" : "border-border bg-muted"
								}`}
							>
								<Text class="text-xs font-medium text-muted-foreground">{axis().label}</Text>
								<Text class="text-xs font-bold tabular-nums text-foreground">{formatScore(axis().value)}</Text>
							</View>
						)}
					</Each>
				</View>
			</If>
		</SectionCard>
	);
}
