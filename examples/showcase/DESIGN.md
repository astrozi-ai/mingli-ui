# Mingli UI Showcase Design Standards

The showcase demonstrates the Bazi and generic chart components shipped by `@iching/mingli-ui` (`mingli-ui` NSH TSX nshm) using static view fixtures from `@iching/bazi/view` (`0.9.0`) and the generic chart view contracts (`v1`). `ZiweiPalaceChart` waits for `@iching/ziwei/view` `0.6.0` (`Ancienttwo/fortune-algo#655`).

## Visual language

- Inherits AstroZi's warm rice-paper light palette (`#fffef6` ground, `#ffffff` cards, `#3d0b5b` royal indigo primary) and celestial dark palette (`#1a2242` ground, `#232d57` cards, `#fbcb0a` gold primary), defined centrally in `theme.json`.
- Five-element colors (`wood`, `fire`, `earth`, `metal`, `water`) are calibrated per appearance for legibility on both light and dark surfaces.
- Every color, spacing step, font size, and radius comes from semantic tokens and Tailwind scales; zero raw hex literals appear in TSX.

## Target families

- **Desktop (macOS / Linux / Windows / Web)**: 1200×860 reference window, compact pointer controls, keyboard focus rings (`focus-visible:outline-ring`), hover washes, and side-by-side overview grid.
- **Mobile (iOS / Android)**: single-column vertical flow with safe-area padding (`pt-[env(safe-area-inset-top)]`, `pb-[env(safe-area-inset-bottom)]`) and tap-friendly controls.

## Motion inventory

Every state change on the showcase screen is mapped below and respects `reduceMotion()` / `motion-reduce:`:

| State change | Element | Tool | Tokens / Parameters | Reduced motion |
| --- | --- | --- | --- | --- |
| Section tab switch | `SegmentedSwitch` buttons | Tailwind transition | `PRESS_TRANSITION` (`150ms`, `active:scale-[0.98]`) | Instant, scale `1` |
| Theme toggle press | Light / Dark button | Tailwind transition | `PRESS_TRANSITION` (`150ms`, `active:scale-[0.98]`) | Instant, scale `1` |
| Bazi pillar / fortune cell press | `BaziFourPillarChart` / `BaziFortuneTable` cells | Tailwind transition | `CELL_TRANSITION` (`transition-colors duration-150`) | Instant |
| Five-element bar appear & hover dim | `FiveElementChart` (`Plot` + `Bar`) | `PlotMotion` (`chartPlotMotion`) | `appear: 420ms`, `stagger: 0.22`, `enter/exit: 120ms`, `pointer` spring | `null` (instant) |
| Radar polygon appear & hover vertex | `AbilityRadarChart` (`Plot` + `RadialLine`) | `PlotMotion` (`chartPlotMotion`) | `appear: 420ms`, `update: 260ms`, `pointer` spring | `null` (instant) |
