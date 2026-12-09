// Multi-axis ability radar chart (能力雷达图) built on native `nsh/base/plot`.
// Renders caller-supplied `RadarChartView` data only; never computes scores or readings.
import type { JSX } from "nsh";
import { signal, Text, View } from "nsh";
import { Plot, RadialGrid, RadialLine } from "nsh/base/plot";
import { chartPlotMotion } from "../theme/motion";
import type { RadarAxisDatum, RadarChartView, RadarTone } from "../types/charts";
import { SectionCard } from "../ui/SectionCard";

export interface AbilityRadarChartProps {
  /** Pre-computed radar chart view data (contract version 1). */
  data: RadarChartView;
  title?: string;
  subtitle?: string;
  /** Square plot height in points (default 240). */
  size?: number;
  /** Show the structured axis score grid beneath the radar (default true). */
  showAxisList?: boolean;
  /** Optional header action rendered on the right side of the card header. */
  trailing?: JSX.Element;
  testID?: string;
}

const SERIES_STYLE: Record<RadarTone, { line: string; dot: string; swatch: string }> = {
  primary: {
    line: "stroke-chart-series-a fill-chart-series-a-fill stroke-2",
    dot: "h-2 w-2 rounded-full bg-chart-series-a border border-card",
    swatch: "bg-chart-series-a",
  },
  secondary: {
    line: "stroke-chart-series-b fill-chart-series-b-fill stroke-2",
    dot: "h-2 w-2 rounded-full bg-chart-series-b border border-card",
    swatch: "bg-chart-series-b",
  },
  wood: {
    line: "stroke-wood fill-wood/20 stroke-2",
    dot: "h-2 w-2 rounded-full bg-wood border border-card",
    swatch: "bg-wood",
  },
  fire: {
    line: "stroke-fire fill-fire/20 stroke-2",
    dot: "h-2 w-2 rounded-full bg-fire border border-card",
    swatch: "bg-fire",
  },
  earth: {
    line: "stroke-earth fill-earth/20 stroke-2",
    dot: "h-2 w-2 rounded-full bg-earth border border-card",
    swatch: "bg-earth",
  },
  metal: {
    line: "stroke-metal fill-metal/20 stroke-2",
    dot: "h-2 w-2 rounded-full bg-metal border border-card",
    swatch: "bg-metal",
  },
  water: {
    line: "stroke-water fill-water/20 stroke-2",
    dot: "h-2 w-2 rounded-full bg-water border border-card",
    swatch: "bg-water",
  },
};

interface PolarLabel {
  readonly key: string;
  readonly label: string;
  readonly value: number;
  readonly left: number;
  readonly top: number;
}

function formatScore(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/**
 * Multi-axis ability radar chart using native `Plot`, `RadialGrid`, and `RadialLine`.
 * Supports light/dark semantic tokens, optional comparison series, and keyboard stepping.
 */
export function AbilityRadarChart(props: AbilityRadarChartProps) {
  const hoveredIndex = signal<number | null>(null);

  const axes = (): readonly RadarAxisDatum[] => props.data.axes;
  const maxVal = () => props.data.max ?? 100;
  const rings = () => {
    if (props.data.rings && props.data.rings.length > 0) return [...props.data.rings];
    const m = maxVal();
    return [m * 0.25, m * 0.5, m * 0.75, m];
  };
  const plotSize = () => props.size ?? 240;
  const showAxisList = () => props.showAxisList ?? true;
  const extraSeries = () => props.data.series ?? [];

  const activeAxis = () => {
    const idx = hoveredIndex();
    if (idx === null) return null;
    return axes()[idx] ?? null;
  };

  /**
   * Place axis labels around the radar polygon perimeter matching `RadialLine`'s
   * angle convention (0 rad at 12 o'clock, advancing clockwise).
   */
  const polarLabels = (): PolarLabel[] => {
    const list = axes();
    const count = list.length;
    if (count === 0) return [];
    const size = plotSize();
    const center = size / 2;
    const labelRadius = size * 0.43; // outerRadius is 70% -> polygon radius is 0.35 * size
    const labelWidth = 64;
    const labelHeight = 18;
    return list.map((axis, idx) => {
      const theta = (idx / count) * Math.PI * 2;
      const cx = center + Math.sin(theta) * labelRadius;
      const cy = center - Math.cos(theta) * labelRadius;
      return {
        key: axis.key,
        label: axis.label,
        value: axis.value,
        left: Math.round(cx - labelWidth / 2),
        top: Math.round(cy - labelHeight / 2),
      };
    });
  };

  const a11ySummary = () =>
    axes()
      .map((a) => `${a.label} ${formatScore(a.value)}/${maxVal()}`)
      .join("，");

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
                class="flex-row items-center gap-1.5 rounded-full border border-palace-selected-border/40 bg-palace-selected px-2.5 py-0.5"
              >
                <Text class="text-xs font-semibold tabular-nums text-palace-life">
                  {`${axis().label} ${formatScore(axis().value)} / ${maxVal()}`}
                </Text>
              </View>
            )}
          </If>
          <If when={Boolean(props.trailing)}>{props.trailing}</If>
        </View>
      }
    >
      {/* Radar plot container with perimeter labels */}
      <View
        style={{ height: plotSize() }}
        class="relative w-full items-center justify-center"
      >
        <View style={{ width: plotSize(), height: plotSize() }} class="relative">
          <Plot
            testID="ability-radar-plot"
            data={[...axes()]}
            yScale={{ type: "linear", domain: [0, maxVal()] }}
            motion={chartPlotMotion()}
            appearGeneration={1}
            accessibilityLabel={`能力雷达图：${a11ySummary()}`}
            accessibilityValue={
              activeAxis()
                ? {
                    now: activeAxis()!.value,
                    min: 0,
                    max: maxVal(),
                    text: `${activeAxis()!.label} ${formatScore(activeAxis()!.value)} / ${maxVal()}`,
                  }
                : undefined
            }
            onHoverChange={({ index }) => hoveredIndex.set(index)}
            class="h-full w-full rounded-md focus-visible:outline-2 focus-visible:outline-ring"
          >
            <RadialGrid
              rings={rings()}
              spokes
              outerRadius="70%"
              class="stroke-chart-grid stroke-1"
            />
            <RadialLine
              radius="value"
              closed
              dot
              outerRadius="70%"
              class={SERIES_STYLE.primary.line}
              dotClass={SERIES_STYLE.primary.dot}
              hoverDotClass="h-3 w-3 rounded-full bg-primary border-2 border-card"
            />
            <Each of={extraSeries()} key={(s) => s.id}>
              {(series) => {
                const tone = () => series().tone ?? "secondary";
                const tokens = () => SERIES_STYLE[tone()];
                return (
                  <RadialLine
                    radius={(_row: RadarAxisDatum, idx: number) => series().values[idx] ?? 0}
                    closed
                    dot
                    outerRadius="70%"
                    class={tokens().line}
                    dotClass={tokens().dot}
                    hoverDotClass="h-2.5 w-2.5 rounded-full bg-chart-series-b border border-card"
                  />
                );
              }}
            </Each>
          </Plot>

          {/* Perimeter labels placed around the outer polygon */}
          <Each of={polarLabels()} key={(item) => item.key}>
            {(item, idx) => {
              const isHighlighted = () => hoveredIndex() === idx();
              return (
                <View
                  style={{
                    position: "absolute",
                    left: item().left,
                    top: item().top,
                    width: 64,
                    height: 18,
                  }}
                  class="pointer-events-none items-center justify-center"
                >
                  <Text
                    class={`text-center text-xs ${
                      isHighlighted()
                        ? "font-bold text-primary"
                        : "font-semibold text-foreground"
                    }`}
                  >
                    {item().label}
                  </Text>
                </View>
              );
            }}
          </Each>
        </View>
      </View>

      {/* Series legend when comparison series are provided */}
      <If when={extraSeries().length > 0}>
        <View class="mt-2 flex-row flex-wrap items-center justify-center gap-4">
          <View class="flex-row items-center gap-1.5">
            <View class={`h-2.5 w-2.5 rounded-full ${SERIES_STYLE.primary.swatch}`} />
            <Text class="text-xs font-medium text-foreground">
              {props.data.primaryName ?? "当前盘面"}
            </Text>
          </View>
          <Each of={extraSeries()} key={(s) => s.id}>
            {(series) => {
              const tone = () => series().tone ?? "secondary";
              return (
                <View class="flex-row items-center gap-1.5">
                  <View class={`h-2.5 w-2.5 rounded-full ${SERIES_STYLE[tone()].swatch}`} />
                  <Text class="text-xs font-medium text-muted-foreground">{series().name}</Text>
                </View>
              );
            }}
          </Each>
        </View>
      </If>

      {/* Structured axis score grid so values are always legible without hover */}
      <If when={showAxisList()}>
        <View class="mt-3 w-full flex-row flex-wrap gap-1.5">
          <Each of={axes()} key={(axis) => axis.key}>
            {(axis, idx) => {
              const isHighlighted = () => hoveredIndex() === idx();
              return (
                <View
                  testID={`radar-axis-${axis().key}`}
                  class={`min-w-[30%] flex-1 flex-row items-center justify-between rounded-md border px-2.5 py-1.5 ${
                    isHighlighted()
                      ? "border-palace-selected-border bg-palace-selected"
                      : "border-border bg-secondary/50"
                  }`}
                >
                  <Text class="text-xs font-medium text-muted-foreground">{axis().label}</Text>
                  <Text class="text-xs font-bold tabular-nums text-foreground">
                    {formatScore(axis().value)}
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
