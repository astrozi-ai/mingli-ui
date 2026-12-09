// Mingli UI Showcase App: renders all shipped @iching/mingli-ui components from static view fixtures.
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
  ZiweiPalaceChart,
  type BaziChartMode,
  type BaziPaipanColumnKey,
  type ZiweiBoardCell,
} from "mingli-ui";
import {
  ABILITY_RADAR_FIXTURE,
  BAZI_VIEW_FIXTURE,
  FIVE_ELEMENT_FIXTURE,
  lookupBaziSelection,
  ZIWEI_FIXTURE,
} from "./fixtures";

type TabKey = "overview" | "ziwei" | "bazi" | "charts";
type OverlayKey = "natal" | "majorPeriod" | "yearly" | "monthly";

const TAB_OPTIONS = [
  { value: "overview" as const, label: "总览", testID: "tab-overview" },
  { value: "ziwei" as const, label: "紫微十二宫", testID: "tab-ziwei" },
  { value: "bazi" as const, label: "八字四柱", testID: "tab-bazi" },
  { value: "charts" as const, label: "通用图表", testID: "tab-charts" },
];

const OVERLAY_OPTIONS = [
  { value: "natal" as const, label: "本命", testID: "overlay-natal" },
  { value: "majorPeriod" as const, label: "大限", testID: "overlay-major" },
  { value: "yearly" as const, label: "流年", testID: "overlay-yearly" },
  { value: "monthly" as const, label: "流月", testID: "overlay-monthly" },
];

const BAZI_MODE_OPTIONS = [
  { value: "full" as const, label: "全盘六柱", testID: "bazi-mode-full" },
  { value: "natal" as const, label: "原局四柱", testID: "bazi-mode-natal" },
];

function ShowcaseApp() {
  const activeTab = signal<TabKey>("overview");
  const ziweiOverlay = signal<OverlayKey>("yearly");
  const selectedPalaceBranch = signal<number | null>(
    ZIWEI_FIXTURE.board.cells.find((c) => c.isLifePalace)?.branchIndex ?? null,
  );
  const baziMode = signal<BaziChartMode>("full");
  const selectedYear = signal<number>(2026);
  const selectedColumn = signal<BaziPaipanColumnKey | null>("day");
  const showRadarComparison = signal<boolean>(true);

  const isWide = () => windowSize().width >= 960;
  const dark = () => colorScheme() === "dark";

  const currentOverlay = () => {
    const key = ziweiOverlay();
    if (key === "natal") return null;
    return ZIWEI_FIXTURE.overlays[key];
  };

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

  const handlePalaceSelect = (cell: ZiweiBoardCell) => {
    selectedPalaceBranch.set(cell.branchIndex);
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
              @iching/ziwei/view 0.5.0 · @iching/bazi/view 0.9.0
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
        {/* Overview: all 4 shipped chart components in one balanced grid */}
        <If when={activeTab() === "overview"}>
          <View class={isWide() ? "w-full flex-row items-start gap-4" : "w-full gap-4"}>
            <View class={isWide() ? "flex-1 gap-4" : "w-full gap-4"}>
              <SectionCard
                title="紫微十二宫盘"
                subtitle="数据源：@iching/ziwei/view (0.5.0) · ZiweiBoardView"
                trailing={
                  <Badge
                    compact
                    label={currentOverlay()?.title ?? "本命十二宫"}
                    variant="neutral"
                  />
                }
              >
                <ZiweiPalaceChart
                  board={ZIWEI_FIXTURE.board}
                  overlayLabels={currentOverlay()?.labels}
                  overlayTitle={currentOverlay()?.title}
                  selectedBranchIndex={selectedPalaceBranch()}
                  onSelectPalace={handlePalaceSelect}
                  centerHeader={ZIWEI_FIXTURE.meta}
                />
              </SectionCard>

              <FiveElementChart
                data={FIVE_ELEMENT_FIXTURE}
                title="五行分布"
                subtitle="数据源：FiveElementDistributionView (v1)"
              />
            </View>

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

              <AbilityRadarChart
                data={radarData()}
                title="能力雷达"
                subtitle="数据源：RadarChartView (v1)"
              />
            </View>
          </View>
        </If>

        {/* Dedicated Ziwei view */}
        <If when={activeTab() === "ziwei"}>
          <View class="w-full max-w-2xl self-center gap-3">
            <SegmentedSwitch
              testID="ziwei-overlay-switch"
              accessibilityLabel="紫微运限图层"
              options={OVERLAY_OPTIONS}
              value={ziweiOverlay()}
              onChange={(key) => ziweiOverlay.set(key)}
            />
            <ZiweiPalaceChart
              board={ZIWEI_FIXTURE.board}
              overlayLabels={currentOverlay()?.labels}
              overlayTitle={currentOverlay()?.title}
              selectedBranchIndex={selectedPalaceBranch()}
              onSelectPalace={handlePalaceSelect}
              centerHeader={ZIWEI_FIXTURE.meta}
            />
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
