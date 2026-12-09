import { computed, type JSX, mount, Scroll, signal, Text, View, windowSize } from "nsh";
import type { MingliTerm } from "mingli-ui";
import { BaziPaipan } from "mingli-ui/bazi";
import { AbilityRadarChart, FiveElementChart } from "mingli-ui/charts";
import { SAMPLE_FIVE_ELEMENTS, SAMPLE_RADAR } from "./charts-sample";
import { ZiweiBoard, type ZiweiBoardMode } from "mingli-ui/ziwei";
import type { BaziPaipanView } from "@iching/bazi/view";
import type {
	ZiweiBoardCenterView,
	ZiweiBoardView,
	ZiweiSanheLayerView,
	ZiweiSihuaLayerView,
	ZiweiTimingLayerView,
} from "@iching/ziwei/view";
import male1990 from "./fixtures/bazi-1990-male.json";
import female2001 from "./fixtures/bazi-2001-female.json";
import ziweiMale1990 from "./fixtures/ziwei-1990-male.json";
import ziweiFemale2001 from "./fixtures/ziwei-2001-female.json";
import { selectBaziPaipanYear } from "./vendor/bazi-select.js";

/** What `scripts/prepare-example.ts` writes for 紫微: layers precomputed per palace index. */
interface ZiweiFixture {
	board: ZiweiBoardView;
	center: ZiweiBoardCenterView;
	sihua: ZiweiSihuaLayerView[];
	sanhe: ZiweiSanheLayerView[];
	timing: ZiweiTimingLayerView;
}

const CHARTS = [
	{
		id: "male1990",
		label: "1990 男",
		view: male1990 as unknown as BaziPaipanView,
		ziwei: ziweiMale1990 as unknown as ZiweiFixture,
	},
	{
		id: "female2001",
		label: "2001 女",
		view: female2001 as unknown as BaziPaipanView,
		ziwei: ziweiFemale2001 as unknown as ZiweiFixture,
	},
];

function Toggle(props: { label: string; selected: boolean; onPress: () => void }) {
	return (
		<View
			role="button"
			accessibilityLabel={props.label}
			accessibilityState={{ selected: props.selected }}
			onPress={props.onPress}
			class={`rounded-(--radius) px-3 py-1.5 ${props.selected ? "bg-primary" : "bg-muted"}`}
		>
			<Text class={props.selected ? "text-sm text-primary-foreground" : "text-sm text-foreground"}>{props.label}</Text>
		</View>
	);
}

function ZiweiSection(props: { fixture: ZiweiFixture; onTermPress: (term: MingliTerm) => void }) {
	const mode = signal<ZiweiBoardMode>("sihua");
	const selected = signal<number>(props.fixture.center.lifePalaceIndex);
	return (
		<View class="gap-2 p-2" testID="ziwei-section">
			<View class="flex-row items-center gap-2">
				<Toggle label="四化盘" selected={mode() === "sihua"} onPress={() => mode.set("sihua")} />
				<Toggle label="三合盘" selected={mode() === "sanhe"} onPress={() => mode.set("sanhe")} />
				<Text class="ml-auto text-sm text-muted-foreground" testID="selected-palace">
					{`选中 ${props.fixture.board.cells.find((cell) => cell.branchIndex === selected())?.palaceName ?? ""}`}
				</Text>
			</View>
			<ZiweiBoard
				board={props.fixture.board}
				center={props.fixture.center}
				mode={mode()}
				selectedPalaceIndex={selected()}
				sihua={props.fixture.sihua[selected()]}
				sanhe={props.fixture.sanhe[selected()]}
				timing={props.fixture.timing}
				onPalaceSelect={selected.set}
				onTermPress={props.onTermPress}
			/>
		</View>
	);
}

/**
 * A desktop window (900pt and wider) splits in half: the chart on the left, the host's own work
 * area (an agent conversation, notes) on the right. A phone shows the chart alone.
 */
function Workspace(props: { chart: () => JSX.Element; aside: () => JSX.Element }) {
	const wide = () => windowSize().width >= 900;
	return (
		<If when={wide()} else={<Scroll class="flex-1">{props.chart()}</Scroll>}>
			<View class="flex-1 flex-row">
				<Scroll class="flex-1 border-r border-border">{props.chart()}</Scroll>
				<View class="flex-1" testID="workspace">
					{props.aside()}
				</View>
			</View>
		</If>
	);
}

function WorkArea() {
	return (
		<View class="flex-1 gap-2 p-4">
			<Text class="text-base font-semibold text-foreground">作业区</Text>
			<View class="flex-1 items-center justify-center rounded-(--radius) border border-dashed border-border bg-card p-6">
				<Text class="text-center text-sm text-muted-foreground">
					宿主在这里放 Agent 对话、笔记或解读。排盘组件只占左半屏。
				</Text>
			</View>
		</View>
	);
}

function App() {
	const chartIndex = signal(0);
	const view = computed(() => CHARTS[chartIndex()]!.view);
	const selectedYear = signal(view().reference.year);
	const selection = computed(() => selectBaziPaipanYear(view(), selectedYear()));
	const lastTerm = signal<MingliTerm | null>(null);
	const shushu = signal<"bazi" | "ziwei">("bazi");
	const switchChart = (index: number) => {
		chartIndex.set(index);
		selectedYear.set(CHARTS[index]!.view.reference.year);
	};
	const termLine = () => (
		<Text class="px-1 text-xs text-muted-foreground" testID="last-term">
			{lastTerm() ? `术语：${lastTerm()!.term}（${lastTerm()!.kind}）` : "点天干、地支、十神或星曜看术语回调"}
		</Text>
	);
	return (
		<View class="flex-1 bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
			<View class="flex-row items-center gap-2 border-b border-border px-3 py-2">
				{CHARTS.map((chart, index) => (
					<Toggle label={chart.label} selected={chartIndex() === index} onPress={() => switchChart(index)} />
				))}
				<Toggle label="八字" selected={shushu() === "bazi"} onPress={() => shushu.set("bazi")} />
				<Toggle label="紫微" selected={shushu() === "ziwei"} onPress={() => shushu.set("ziwei")} />
				<Text class="ml-auto text-sm text-muted-foreground" testID="selected-year">
					流年 {selectedYear()}
				</Text>
			</View>
			<Workspace
				chart={() => (
				<If
					when={shushu() === "bazi"}
					else={
						<View>
							<Each of={[CHARTS[chartIndex()]!]} key={(chart) => chart.id}>
								{(chart) => <ZiweiSection fixture={chart().ziwei} onTermPress={lastTerm.set} />}
							</Each>
							{termLine()}
						</View>
					}
				>
					<View>
						<BaziPaipan
							class="p-2"
							view={view()}
							selectedYear={selectedYear()}
							selection={selection()}
							onYearSelect={selectedYear.set}
							onTermPress={lastTerm.set}
							footer={termLine()}
						/>
						<View class="gap-3 p-2">
							<FiveElementChart data={SAMPLE_FIVE_ELEMENTS} subtitle="示例数据" />
							<AbilityRadarChart data={SAMPLE_RADAR} subtitle="示例数据" />
						</View>
					</View>
				</If>
				)}
				aside={() => <WorkArea />}
			/>
		</View>
	);
}

mount(App);
