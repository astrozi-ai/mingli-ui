// Mingli UI Showcase App: renders Bazi and Generic Chart components from static view fixtures.
import { colorScheme, mount, Scroll, setColorScheme, signal, Text, View, windowSize } from "nsh";
import { Button } from "nsh/base";
import { isAvailable as desktopAvailable, titleBar, Window } from "nsh/desktop";
import {
  AbilityRadarChart,
  Badge,
  BaziFortuneTable,
  BaziFourPillarChart,
  FiveElementChart,
  PRESS_TRANSITION,
  SectionCard,
  SegmentedSwitch,
  type BaziChartMode,
  type BaziPaipanColumnKey,
} from "mingli-ui";
import {
  ABILITY_RADAR_FIXTURE,
  BAZI_VIEW_FIXTURE,
  FIVE_ELEMENT_FIXTURE,
  lookupBaziSelection,
} from "./fixtures";

type TabKey = "overview" | "bazi" | "charts";

const TAB_OPTIONS = [
  { value: "overview" as const, label: "总览", testID: "tab-overview" },
  { value: "bazi" as const, label: "八字四柱", testID: "tab-bazi" },
  { value: "charts" as const, label: "通用图表", testID: "tab-charts" },
];

const BAZI_MODE_OPTIONS = [
  { value: "full" as const, label: "全盘六柱", testID: "bazi-mode-full" },
  { value: "natal" as const, label: "原局四柱", testID: "bazi-mode-natal" },
];

function ShowcaseApp() {
  const activeTab = signal<TabKey>("overview");
  const baziMode = signal<BaziChartMode>("full");
  const selectedYear = signal<number>(2026);
  const selectedColumn = signal<BaziPaipanColumnKey | null>("day");
  const showRadarComparison = signal<boolean>(true);

  const isWide = () => windowSize().width >= 960;
  const dark = () => colorScheme() === "dark";

  const baziSelection = () => lookupBaziSelection(BAZI_VIEW_FIXTURE, selectedYear());

  const radarData = () =>
    showRadarComparison()
      ? ABILITY_RADAR_FIXTURE
      : {
          ...ABILITY_RADAR_FIXTURE,
          series: [],
        };

  const toggleTheme = () => {
    setColorScheme(dark() ? "light" : "dark");
  };

  const barMetrics = () => (desktopAvailable ? titleBar() : null);

  return (
    <View
      testID="showcase-root"
      class="flex-1 bg-background pt-[env(safe-area-inset-top)]"
    >
      {/* Top chrome bar */}
      <View
        style={
          barMetrics()
            ? {
                paddingLeft: Math.max(16, barMetrics()!.left + 12),
                paddingRight: Math.max(16, barMetrics()!.right + 12),
                minHeight: Math.max(52, barMetrics()!.height),
              }
            : undefined
        }
        class="w-full flex-row items-center justify-between gap-3 border-b border-border bg-card px-4 py-2.5"
      >
        <View desktop={{ windowDrag: true }} class="flex-1 flex-row items-center gap-2.5">
          <Text class="text-base font-bold text-foreground">Mingli UI</Text>
          <Badge compact label="v0.1.0" variant="primary" />
          <If when={isWide()}>
            <Text class="text-xs text-muted-foreground">
              @iching/bazi/view 0.9.0 · Generic Charts v1
            </Text>
          </If>
        </View>

        <View class="flex-row items-center gap-2">
          <Button
            testID="theme-toggle"
            accessibilityLabel={dark() ? "切换为浅色主题" : "切换为深色主题"}
            onPress={toggleTheme}
            class={`rounded-(--radius) border border-border bg-secondary px-3 py-1.5 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring ${PRESS_TRANSITION}`}
          >
            <Text class="text-xs font-semibold text-secondary-foreground">
              {dark() ? "浅色模式" : "深色模式"}
            </Text>
          </Button>
        </View>
      </View>

      {/* Section tabs */}
      <View class="w-full border-b border-border bg-card/60 px-4 py-2">
        <View class="w-full max-w-5xl self-center">
          <SegmentedSwitch
            testID="showcase-tabs"
            accessibilityLabel="组件视图切换"
            options={TAB_OPTIONS}
            value={activeTab()}
            onChange={(tab) => activeTab.set(tab)}
          />
        </View>
      </View>

      {/* Main scrollable content */}
      <Scroll
        class="flex-1 bg-background"
        contentClass="w-full max-w-6xl self-center gap-4 p-4 pb-[env(safe-area-inset-bottom)]"
      >
        {/* Overview: Bazi sheet + fortune table alongside five-element and radar charts */}
        <If when={activeTab() === "overview"}>
          <View class={isWide() ? "w-full flex-row items-start gap-4" : "w-full gap-4"}>
            <View class={isWide() ? "flex-1 gap-4" : "w-full gap-4"}>
              <SectionCard
                title="八字四柱与岁运"
                subtitle="数据源：@iching/bazi/view (0.9.0) · BaziPaipanSelection & BaziPaipanView"
                trailing={
                  <Badge
                    compact
                    label={`${baziSelection().year.year} ${baziSelection().year.ganZhi.stem}${baziSelection().year.ganZhi.branch}`}
                    variant="primary"
                  />
                }
              >
                <View class="gap-3">
                  <BaziFourPillarChart
                    selection={baziSelection()}
                    mode={baziMode()}
                    selectedColumn={selectedColumn()}
                    onSelectColumn={(key) => selectedColumn.set(key)}
                  />
                  <BaziFortuneTable
                    view={BAZI_VIEW_FIXTURE}
                    selectedYear={selectedYear()}
                    onSelectYear={(year) => selectedYear.set(year)}
                  />
                </View>
              </SectionCard>
            </View>

            <View class={isWide() ? "flex-1 gap-4" : "w-full gap-4"}>
              <FiveElementChart
                data={FIVE_ELEMENT_FIXTURE}
                title="五行分布"
                subtitle="数据源：FiveElementDistributionView (v1)"
              />
              <AbilityRadarChart
                data={radarData()}
                title="能力雷达"
                subtitle="数据源：RadarChartView (v1)"
              />
            </View>
          </View>
        </If>

        {/* Dedicated Bazi view */}
        <If when={activeTab() === "bazi"}>
          <View class="w-full max-w-2xl self-center gap-3">
            <SegmentedSwitch
              testID="bazi-mode-switch"
              accessibilityLabel="八字排盘列数"
              options={BAZI_MODE_OPTIONS}
              value={baziMode()}
              onChange={(mode) => baziMode.set(mode)}
            />
            <BaziFourPillarChart
              selection={baziSelection()}
              mode={baziMode()}
              selectedColumn={selectedColumn()}
              onSelectColumn={(key) => selectedColumn.set(key)}
            />
            <BaziFortuneTable
              view={BAZI_VIEW_FIXTURE}
              selectedYear={selectedYear()}
              onSelectYear={(year) => selectedYear.set(year)}
            />
          </View>
        </If>

        {/* Dedicated Generic Charts view */}
        <If when={activeTab() === "charts"}>
          <View class={isWide() ? "w-full flex-row items-start gap-4" : "w-full gap-4"}>
            <View class={isWide() ? "flex-1" : "w-full"}>
              <FiveElementChart
                data={FIVE_ELEMENT_FIXTURE}
                title="五行分布"
                subtitle="数据源：FiveElementDistributionView (v1)"
              />
            </View>
            <View class={isWide() ? "flex-1" : "w-full"}>
              <AbilityRadarChart
                data={radarData()}
                title="能力雷达"
                subtitle="数据源：RadarChartView (v1)"
                trailing={
                  <Button
                    testID="radar-comparison-toggle"
                    accessibilityLabel="切换大运对比系列"
                    onPress={() => showRadarComparison.update((v) => !v)}
                    class={`rounded-(--radius) border border-border bg-secondary px-2.5 py-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring ${PRESS_TRANSITION}`}
                  >
                    <Text class="text-xs font-semibold text-secondary-foreground">
                      {showRadarComparison() ? "隐藏大运对比" : "显示大运对比"}
                    </Text>
                  </Button>
                }
              />
            </View>
          </View>
        </If>
      </Scroll>
    </View>
  );
}

mount(() => (
  <Window
    id="main"
    title="Mingli UI Showcase"
    titleBar={{ style: "hidden", height: 52 }}
    defaultSize={{ width: 1200, height: 860 }}
  >
    <ShowcaseApp />
  </Window>
));
