/**
 * Types shared across 术数, taken from `@iching/<术数>/view`. Only `import type` is used:
 * types are erased when the app bundles, so the nshm never resolves an npm package at run time
 * (a TSX nshm cannot import npm packages).
 */
import type { BaziPaipanPillarColumn } from "@iching/bazi/view";

/** 五行：木火土金水。 */
export type ElementName = NonNullable<BaziPaipanPillarColumn["stemElement"]>;
