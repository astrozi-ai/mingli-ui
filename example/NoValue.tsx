// BaziPillarTable with a `noValue` the host turns on and off without remounting it.
import { host, mount, Scroll, signal, View } from "nsh";
import { BaziPillarTable } from "mingli-ui/bazi";
import type { MingliSnapshots } from "../src/catalog/index.ts";
import snapshots from "./fixtures/catalog-snapshots.json";
import { selectBaziPaipanYear } from "./vendor/bazi-select.js";

const SNAPSHOTS = snapshots as unknown as MingliSnapshots;
const FORTUNE = SNAPSHOTS.BaziFortuneTable;
const noValue = signal<string | undefined>("无值");
host.on("noValue", (value) => noValue.set(typeof value === "string" ? value : undefined));

mount(() => (
	<Scroll class="flex-1 bg-background">
		<View class="gap-4 p-4">
			<BaziPillarTable selection={selectBaziPaipanYear(FORTUNE, FORTUNE.birthYear)} noValue={noValue()} />
		</View>
	</Scroll>
));
