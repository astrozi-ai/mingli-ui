// Every component of catalog/catalog.json drawn through gen-ui's renderer, from the bound snapshots
// `bun run prepare-example` writes (fixtures/catalog-snapshots.json), plus a failed and a degraded block.
import { host, mount, Scroll, token, View } from "nsh";
import {
	CatalogRegistry,
	GenUiItem,
	GenUiRenderer,
	type ItemAppearance,
	type ReadResult,
	type RendererSource,
} from "../catalog/.gen-ui/src/index.ts";
import {
	standardBlockAppearance,
	standardCatalog,
	standardUpgradeAppearance,
} from "../catalog/.gen-ui/catalogs/standard/nsh/index.ts";
import { mingliCatalog } from "../catalog/nsh/catalog.tsx";
import { MINGLI_CATALOG_ID, type MingliSnapshots } from "../src/catalog/index.ts";
import snapshots from "./fixtures/catalog-snapshots.json";
import { ITEMS, STRINGS } from "./gen-ui-items.ts";
import { selectBaziPaipanYear } from "./vendor/bazi-select.js";

const SNAPSHOTS = snapshots as unknown as MingliSnapshots;
/** Blocks bound to another snapshot than their component's fixture: the birth year comes before the first 大运. */
const BOUND: Readonly<Record<string, unknown>> = {
	pillars_birth_year: selectBaziPaipanYear(SNAPSHOTS.BaziFortuneTable, SNAPSHOTS.BaziFortuneTable.birthYear),
};
const STANDARD = "aimpact-inc/gen-ui/standard/v1";

function read(itemKey: string): ReadResult {
	const item = ITEMS[itemKey]!;
	return {
		kind: "surface",
		rev: 1,
		createSurface: {
			version: "1.0",
			createSurface: {
				surfaceId: `${itemKey}.r1`,
				catalogId: STANDARD,
				components: [
					{ id: "root", component: "Column", children: ["blk"] },
					{ id: "blk", component: item.component, "@catalogId": MINGLI_CATALOG_ID, snapshot: { "@path": "/bindings/data" }, ...item.props },
				],
				dataModel: { bindings: { data: BOUND[itemKey] ?? SNAPSHOTS[item.component] }, status: { blk: item.status }, ui: {} },
			},
		},
	};
}

const source: RendererSource = {
	read: async (_botId, itemKey) => read(itemKey),
	act: async () => {},
	retryBlock: async () => {},
};

const registry = new CatalogRegistry();
registry.register(standardCatalog({ strings: STRINGS, allowLink: () => false }));
registry.register(mingliCatalog(STRINGS));
const renderer = new GenUiRenderer({ registry, source, profile: true, diagnostics: (d) => host.post("diagnostic", d) });
const appearance: ItemAppearance = { ...standardBlockAppearance(STRINGS), upgradeRequired: standardUpgradeAppearance(STRINGS) };

host.on("tokens", () =>
	host.post("tokens", {
		foreground: token("foreground"),
		muted: token("muted"),
		mutedForeground: token("muted-foreground"),
		aiNarrativeForeground: token("ai-narrative-foreground"),
	}),
);

mount(() => (
	<Scroll class="flex-1 bg-background">
		<View class="gap-4 p-4">
			<Each of={Object.keys(ITEMS)} key={(itemKey) => itemKey}>
				{(itemKey) => (
					<GenUiItem
						renderer={renderer}
						botId="bot"
						itemKey={itemKey()}
						projection={() => ({ rev: 1, acceptedActions: [] })}
						appearance={appearance}
					/>
				)}
			</Each>
		</View>
	</Scroll>
));
