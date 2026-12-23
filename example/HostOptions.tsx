/** What a host can add to the charts: another script, its own glossary, years a decade at a time, notes in a palace. */
import { MingliText } from "mingli-ui";
import { BaziPaipan } from "mingli-ui/bazi";
import { ZiweiBoard, type ZiweiBoardMode } from "mingli-ui/ziwei";
import type { BaziPaipanView } from "@iching/bazi/view";
import type { ZiweiBoardCenterView, ZiweiBoardView, ZiweiSanheLayerView, ZiweiTimingLayerView } from "@iching/ziwei/view";
import { computed, mount, Scroll, signal, Text, View } from "nsh";
import bazi from "./fixtures/bazi-1990-male.json";
import ziwei from "./fixtures/ziwei-1990-male.json";
import { selectBaziPaipanYear } from "./vendor/bazi-select.js";

/** Enough of a conversion to see it work; a real host brings its own. */
const TRADITIONAL: Record<string, string> = { 长: "長", 财: "財", 岁: "歲", 运: "運", 惊: "驚", 蛰: "蟄", 阳: "陽", 迁: "遷", 时: "時" };
const toTraditional = (text: string) => Array.from(text, (glyph) => TRADITIONAL[glyph] ?? glyph).join("");

const life = bazi as unknown as BaziPaipanView;
const fixture = ziwei as unknown as {
	board: ZiweiBoardView;
	center: ZiweiBoardCenterView;
	sanhe: ZiweiSanheLayerView[];
	timing: ZiweiTimingLayerView;
};

/** The view with only the years around one: a new object for each decade, as a host makes that computes them late. */
function decadeOf(year: number): BaziPaipanView {
	const { birthYear, fortune, yearRange } = life;
	const period = fortune.dayun.find((item) => year >= item.startYear && year < item.startYear + 10);
	const from = period?.startYear ?? birthYear;
	const to = period ? from + 9 : fortune.firstDayunStartYear - 1;
	return { ...life, years: life.years.slice(from - yearRange.from, to - yearRange.from + 1), yearRange: { from, to } };
}

function App() {
	const traditional = signal(false);
	const year = signal(life.reference.year);
	const view = computed(() => decadeOf(year()));
	const term = signal("");
	const mode = signal<ZiweiBoardMode>("sanhe");
	return (
		<MingliText.Provider value={(text) => (traditional() ? toTraditional(text) : text)}>
			<Scroll class="flex-1 bg-background">
				<Text role="button" testID="traditional" onPress={() => traditional.set(!traditional())}>
					繁
				</Text>
				<Text role="button" testID="mode" onPress={() => mode.set(mode() === "sanhe" ? "sihua" : "sanhe")}>
					盘
				</Text>
				<Text testID="term">{term()}</Text>
				<BaziPaipan
					view={view()}
					chart={life}
					selectedYear={year()}
					selection={selectBaziPaipanYear(view(), year())}
					onYearSelect={year.set}
					explainsTerm={({ term }) => term === "日主" || term === "正财"}
					onTermPress={(pressed) => term.set(pressed.term)}
				/>
				<View class="pt-2">
					<ZiweiBoard
						board={fixture.board}
						center={fixture.center}
						mode={mode()}
						selectedPalaceIndex={null}
						sanhe={fixture.sanhe[fixture.center.lifePalaceIndex]}
						timing={fixture.timing}
						palaceNotes={(branchIndex) => (branchIndex === 0 ? ["2026 37岁"] : [])}
					/>
				</View>
			</Scroll>
		</MingliText.Provider>
	);
}

mount(App);
