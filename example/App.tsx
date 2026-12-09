import { computed, mount, Scroll, signal, Text, View } from "nsh";
import type { MingliTerm } from "mingli-ui";
import { BaziPaipan } from "mingli-ui/bazi";
import { AbilityRadarChart, FiveElementChart } from "mingli-ui/charts";
import { SAMPLE_FIVE_ELEMENTS, SAMPLE_RADAR } from "./charts-sample";
import type { BaziPaipanView } from "@iching/bazi/view";
import male1990 from "./fixtures/bazi-1990-male.json";
import female2001 from "./fixtures/bazi-2001-female.json";
import { selectBaziPaipanYear } from "./vendor/bazi-select.js";

const CHARTS = [
	{ id: "male1990", label: "1990 男", view: male1990 as unknown as BaziPaipanView },
	{ id: "female2001", label: "2001 女", view: female2001 as unknown as BaziPaipanView },
];

function App() {
	const chartIndex = signal(0);
	const view = computed(() => CHARTS[chartIndex()]!.view);
	const selectedYear = signal(view().reference.year);
	const selection = computed(() => selectBaziPaipanYear(view(), selectedYear()));
	const lastTerm = signal<MingliTerm | null>(null);
	const switchChart = (index: number) => {
		chartIndex.set(index);
		selectedYear.set(CHARTS[index]!.view.reference.year);
	};
	return (
		<View class="flex-1 bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
			<View class="flex-row items-center gap-2 border-b border-border px-3 py-2">
				{CHARTS.map((chart, index) => (
					<View
						role="button"
						accessibilityLabel={chart.label}
						accessibilityState={{ selected: chartIndex() === index }}
						onPress={() => switchChart(index)}
						class={`rounded-(--radius) px-3 py-1.5 ${chartIndex() === index ? "bg-primary" : "bg-muted"}`}
					>
						<Text class={chartIndex() === index ? "text-sm text-primary-foreground" : "text-sm text-foreground"}>
							{chart.label}
						</Text>
					</View>
				))}
				<Text class="ml-auto text-sm text-muted-foreground" testID="selected-year">
					流年 {selectedYear()}
				</Text>
			</View>
			<Scroll class="flex-1">
				<BaziPaipan
					class="p-2"
					view={view()}
					selectedYear={selectedYear()}
					selection={selection()}
					onYearSelect={selectedYear.set}
					onTermPress={lastTerm.set}
					footer={
						<Text class="px-1 text-xs text-muted-foreground" testID="last-term">
							{lastTerm() ? `术语：${lastTerm()!.term}（${lastTerm()!.kind}）` : "点天干、地支或十神看术语回调"}
						</Text>
					}
				/>
				<View class="gap-3 p-2">
					<FiveElementChart data={SAMPLE_FIVE_ELEMENTS} subtitle="示例数据" />
					<AbilityRadarChart data={SAMPLE_RADAR} subtitle="示例数据" />
				</View>
			</Scroll>
		</View>
	);
}

mount(App);
