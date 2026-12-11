// The NSH implementation of mingli-ui's catalog (catalog/catalog.json) for gen-ui's renderer. Each component draws
// its bound snapshot with the mingli-ui component; the title is model text. gen-ui is imported from the checkout
// catalog/fetch-gen-ui.sh makes, until gen-ui ships as an nshm with its dependencies (aimpact-inc/gen-ui#19).
import type { BaziPaipanSelection, BaziPaipanView } from "@iching/bazi/view";
import { BaziFortuneTable, BaziPillarTable } from "mingli-ui/bazi";
import { AbilityRadarChart, FiveElementChart } from "mingli-ui/charts";
import { ZiweiBoard, type ZiweiBoardMode } from "mingli-ui/ziwei";
import { type JSX, Text, View } from "nsh";
import type { CatalogDefinition, CatalogImplementation, ComponentContext } from "../.gen-ui/src/index.ts";
import { MODEL_TEXT, type StandardStrings } from "../.gen-ui/catalogs/standard/nsh/index.ts";
import type { MingliComponent, MingliSnapshots } from "../../src/catalog/index.ts";
import definition from "../catalog.json";

type Body<C extends MingliComponent> = (snapshot: MingliSnapshots[C], ctx: ComponentContext) => JSX.Element;
type Bodies = { readonly [C in MingliComponent]: Body<C> };

/**
 * The Host admitted each snapshot with the component's closed validator (`MINGLI_ADAPTERS`). A missing value draws
 * blank and announces the app's `noValue` (gen-ui docs/authoring.md, Missing values).
 */
const bodies = ({ noValue }: StandardStrings): Bodies => ({
	BaziPillarTable: (selection: BaziPaipanSelection) => <BaziPillarTable selection={selection} noValue={noValue} />,
	BaziFortuneTable: (view: BaziPaipanView) => <BaziFortuneTable view={view} selectedYear={view.reference.year} />,
	ZiweiBoard: (snapshot, ctx) => (
		<ZiweiBoard
			board={snapshot.board}
			center={snapshot.center}
			mode={ctx.props().mode as ZiweiBoardMode}
			selectedPalaceIndex={snapshot.selectedPalaceIndex}
			sihua={snapshot.sihua}
			sanhe={snapshot.sanhe}
			timing={snapshot.timing}
			noValue={noValue}
		/>
	),
	FiveElementChart: (view) => <FiveElementChart data={view} />,
	AbilityRadarChart: (view) => <AbilityRadarChart data={view} />,
});

function Block<C extends MingliComponent>(props: { ctx: ComponentContext; body: Body<C> }): JSX.Element {
	const { ctx } = props;
	const title = () => {
		const value = ctx.props().title;
		return typeof value === "string" ? value : undefined;
	};
	const snapshot = () => ctx.props().snapshot as MingliSnapshots[C] | undefined;
	return (
		<View testID={ctx.testID} ref={ctx.ref} class="gap-2">
			<If when={title() !== undefined}>
				<Text testID={`${ctx.testID}-title`} class={`text-sm font-semibold ${MODEL_TEXT}`}>
					{title() ?? ""}
				</Text>
			</If>
			<If when={snapshot() !== undefined}>{props.body(snapshot()!, ctx)}</If>
		</View>
	);
}

/** mingli-ui's catalog for gen-ui's `CatalogRegistry`, with the app's gen-ui `strings`. */
export function mingliCatalog(strings: StandardStrings): CatalogImplementation {
	const BODIES = bodies(strings);
	const block = <C extends MingliComponent>(name: C) => ({
		render: (ctx: ComponentContext) => <Block<C> ctx={ctx} body={BODIES[name]} />,
	});
	return {
		definition: definition as unknown as CatalogDefinition,
		components: {
			BaziPillarTable: block("BaziPillarTable"),
			BaziFortuneTable: block("BaziFortuneTable"),
			ZiweiBoard: block("ZiweiBoard"),
			FiveElementChart: block("FiveElementChart"),
			AbilityRadarChart: block("AbilityRadarChart"),
		},
	};
}
