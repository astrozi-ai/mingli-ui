# @iching/mingli-ui

Native Shell (NSH) TSX chart components for Chinese metaphysics, driven strictly by `@iching/*/view` data contracts with light and dark themes.

## Components

| Component | Description | View Contract |
| --- | --- | --- |
| `ZiweiPalaceChart` | Traditional 4×4 twelve-palace Ziwei ring with 2×2 center summary, anchor badges (`命` / `身` / `来因`), overlay labels (`大限` / `流年` / `流月`), and palace selection | `ZiweiBoardView` (`@iching/ziwei/view` `0.5.0`) |
| `BaziFourPillarChart` | Bazi four-pillar (`natal`) and 6-column (`full`) paipan sheet in AstroZi style; every pillar always displays heavenly stem and earthly branch together | `BaziPaipanSelection` (`@iching/bazi/view` `0.9.0`) |
| `BaziFortuneTable` | Interactive `大运 / 流年 / 流月` table with decade and half-year paging; every cell pairs stem and branch with ten gods | `BaziPaipanView` (`@iching/bazi/view` `0.9.0`) |
| `FiveElementChart` | Five-element (`木 火 土 金 水`) bar distribution built on native `nsh/base/plot` with an accessible breakdown strip | `FiveElementDistributionView` (`v1`) |
| `AbilityRadarChart` | Multi-axis ability radar built on native `nsh/base/plot` (`RadialGrid` + `RadialLine`) with comparison series and axis score grid | `RadarChartView` (`v1`) |

See [docs/data-contract.md](docs/data-contract.md) for the complete view type specification and version matrix.

### Pending

The following charts are planned for a future release once their upstream view packages are published to npm:

- **Liuyao hexagram chart** (`@iching/liuyao/view` — pending)
- **I Ching hexagram view** (`@iching/iching/view` — pending)

## Screenshots

### Overview (Light & Dark)

![Mingli UI Showcase — Light](docs/screenshots/showcase-light.png)
![Mingli UI Showcase — Dark](docs/screenshots/showcase-dark.png)

### Component Views

| Ziwei Twelve-Palace (Light) | Ziwei Twelve-Palace (Dark) |
| --- | --- |
| ![Ziwei Light](docs/screenshots/ziwei-light.png) | ![Ziwei Dark](docs/screenshots/ziwei-dark.png) |

| Bazi Four-Pillar & Fortune Table (Light) | Five-Element & Radar Charts (Light) |
| --- | --- |
| ![Bazi Light](docs/screenshots/bazi-light.png) | ![Generic Charts Light](docs/screenshots/charts-light.png) |

## Distribution

### As an NSH TSX module (`nshm`, via git tag)

The repository root ships `nsh.json` (`name: "mingli-ui"`). Once tagged (e.g. `v0.1.0`), NSH apps add it directly:

```sh
nsh add github:astrozi-ai/mingli-ui@v0.1.0
```

Merge `theme.json` into your app's NSH theme so semantic tokens (`wood`, `fire`, `earth`, `metal`, `water`, `grid-*`, `fortune-*`, `palace-*`, `chart-*`) resolve in both light and dark modes.

### As an npm package (`@iching/mingli-ui`)

`package.json` is prepared for scoped publication under `@iching/mingli-ui` with npm provenance (`publishConfig.provenance: true`) and peer dependencies on `@iching/ziwei` (`^0.5.0`) and `@iching/bazi` (`^0.9.0`).

## Usage

```tsx
import {
  AbilityRadarChart,
  BaziFortuneTable,
  BaziFourPillarChart,
  FiveElementChart,
  ZiweiPalaceChart,
} from "mingli-ui";

// Pass pre-computed view objects produced by @iching/ziwei/view and @iching/bazi/view.
// Components never perform chart calculations.
<ZiweiPalaceChart board={ziweiBoard} overlayLabels={yearlyLabels} />
<BaziFourPillarChart selection={baziSelection} mode="full" />
<BaziFortuneTable view={baziView} selectedYear={2026} onSelectYear={setYear} />
<FiveElementChart data={fiveElementData} />
<AbilityRadarChart data={radarData} />
```

## Development

```sh
bun install
nsh check examples/showcase
nsh build examples/showcase
nsh test examples/showcase
nsh run examples/showcase
```

## License

[Apache-2.0](LICENSE)
