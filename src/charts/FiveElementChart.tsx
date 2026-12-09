// Five-element distribution chart (五行分布图) built on native `nsh/base/plot`.
// Renders caller-supplied `FiveElementDistributionView` data only; never computes element weights.
import { colorScheme, signal, Text, View } from "nsh";
import { Bar, Grid, Plot, PlotAxis } from "nsh/base/plot";
import { ELEMENT_BORDER, ELEMENT_DOT, ELEMENT_EN, ELEMENT_TEXT, ELEMENT_WASH, elementColor } from "../theme/elements";
import { chartPlotMotion } from "../theme/motion";
import {
  FIVE_ELEMENTS_ORDER,
  type FiveElement,
  type FiveElementDatum,
  type FiveElementDistributionView,
} from "../types/charts";
import { SectionCard } from "../ui/SectionCard";

export interface FiveElementChartProps {
  /** Pre-computed five-element distribution view data (contract version 1). */
  data: FiveElementDistributionView;
  title?: string;
  subtitle?: string;
  /** Plot canvas height in points (default 180). */
  height?: number;
  /** Show the 5-column numeric summary strip below the plot (default true). */
  showLegend?: boolean;
  testID?: string;
}

interface NormalizedRow {
  readonly element: FiveElement;
  readonly value: number;
  readonly label?: string;
  readonly shareText: string;
}

function formatNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/**
 * Five-element distribution bar chart (木 / 火 / 土 / 金 / 水).
 * Uses semantic theme tokens for both light and dark appearances.
 */
export function FiveElementChart(props: FiveElementChartProps) {
  const hoveredIndex = signal<number | null>(null);

  const rows = (): NormalizedRow[] => {
    const byElement = new Map<FiveElement, FiveElementDatum>();
    for (const item of props.data.items) {
      byElement.set(item.element, item);
    }
    const ordered = FIVE_ELEMENTS_ORDER.map((element) => {
      const found = byElement.get(element);
      return {
        element,
        value: found ? Math.max(0, found.value) : 0,
        label: found?.label,
      };
    });
    const total = ordered.reduce((sum, item) => sum + item.value, 0);
    return ordered.map((item) => ({
      ...item,
      shareText:
        item.label ??
        (total > 0 ? `${Math.round((item.value / total) * 100)}%` : "0%"),
    }));
  };

  const yMax = () => {
    if (props.data.max !== undefined && props.data.max > 0) return props.data.max;
    const peak = rows().reduce((m, r) => Math.max(m, r.value), 0);
    return peak > 0 ? Math.ceil(peak * 1.15) : 10;
  };

  const colorRange = () => {
    void colorScheme();
    return FIVE_ELEMENTS_ORDER.map((el) => elementColor(el));
  };

  const unit = () => props.data.unit ?? "";
  const plotHeight = () => props.height ?? 180;
  const showLegend = () => props.showLegend ?? true;

  const activeRow = () => {
    const idx = hoveredIndex();
    if (idx === null) return null;
    return rows()[idx] ?? null;
  };

  const a11ySummary = () =>
    rows()
      .map((r) => `${r.element}${formatNumber(r.value)}${unit()}`)
      .join("，");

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
              class={`flex-row items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${ELEMENT_WASH[row().element]} ${ELEMENT_BORDER[row().element]}`}
            >
              <View class={`h-2 w-2 rounded-full ${ELEMENT_DOT[row().element]}`} />
              <Text class={`text-xs font-semibold tabular-nums ${ELEMENT_TEXT[row().element]}`}>
                {`${row().element} ${formatNumber(row().value)}${unit()} (${row().shareText})`}
              </Text>
            </View>
          )}
        </If>
      }
    >
      {/* Native plot area */}
      <View class="w-full pl-8 pr-2 pt-2 pb-6">
        <Plot
          testID="five-element-plot"
          data={rows()}
          xScale={{
            type: "band",
            domain: [...FIVE_ELEMENTS_ORDER],
            paddingInner: 0.34,
            paddingOuter: 0.18,
          }}
          yScale={{ type: "linear", domain: [0, yMax()] }}
          colorScale={{
            type: "ordinal",
            domain: [...FIVE_ELEMENTS_ORDER],
            range: colorRange(),
          }}
          motion={chartPlotMotion()}
          appearGeneration={1}
          accessibilityLabel={`五行分布图：${a11ySummary()}`}
          accessibilityValue={
            activeRow()
              ? {
                  now: activeRow()!.value,
                  min: 0,
                  max: yMax(),
                  text: `${activeRow()!.element} ${formatNumber(activeRow()!.value)}${unit()}，占比 ${activeRow()!.shareText}`,
                }
              : undefined
          }
          onHoverChange={({ index }) => hoveredIndex.set(index)}
          style={{ height: plotHeight() }}
          class="w-full rounded-md focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Grid ticks={4} class="stroke-chart-grid stroke-1" />
          <Bar
            value="value"
            color="element"
            cornerRadii={{ topLeft: 6, topRight: 6 }}
            stagger={0.22}
            inactiveOpacity={0.42}
            label={(d: NormalizedRow) => `${formatNumber(d.value)}${unit()}`}
            labelClass="pb-1 text-xs font-semibold tabular-nums text-foreground"
          />
          <PlotAxis
            placement="left"
            ticks={4}
            format={(v) => formatNumber(v)}
            labelClass="pr-2 text-xs tabular-nums text-chart-axis"
          />
          <PlotAxis
            placement="bottom"
            format={(_v, idx) => FIVE_ELEMENTS_ORDER[idx] ?? ""}
            labelClass="pt-1.5 text-xs font-semibold text-foreground"
            lineClass="h-px bg-chart-grid"
          />
        </Plot>
      </View>

      {/* Accessible 5-element breakdown strip (never relies on color alone) */}
      <If when={showLegend()}>
        <View class="mt-2 w-full flex-row gap-1.5">
          <Each of={rows()} key={(r) => r.element}>
            {(row, idx) => {
              const isHighlighted = () => hoveredIndex() === idx();
              return (
                <View
                  testID={`five-element-item-${row().element}`}
                  class={`flex-1 items-center gap-0.5 rounded-md border px-1.5 py-2 ${
                    isHighlighted()
                      ? `${ELEMENT_WASH[row().element]} ${ELEMENT_BORDER[row().element]}`
                      : "border-border bg-secondary/50"
                  }`}
                >
                  <View class="flex-row items-center gap-1">
                    <View class={`h-2 w-2 rounded-full ${ELEMENT_DOT[row().element]}`} />
                    <Text class={`text-xs font-bold ${ELEMENT_TEXT[row().element]}`}>
                      {row().element}
                    </Text>
                  </View>
                  <Text class="text-xs font-semibold tabular-nums text-foreground">
                    {`${formatNumber(row().value)}${unit()}`}
                  </Text>
                  <Text class="text-(length:--text-palace-meta) tabular-nums text-muted-foreground">
                    {`${formatNumber(row().value)}${unit()}` === row().shareText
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
