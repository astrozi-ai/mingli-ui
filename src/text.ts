/**
 * The charts' own words (干支, 十神, 星曜, 节气, headings) are Simplified Chinese. A host that shows another
 * script gives the conversion here, such as `<MingliText.Provider value={toTraditional}>`; every word a chart
 * draws or has read aloud goes through it. What a chart reports (`onTermPress`) stays as the view has it.
 * The function may read signals: the chart follows when its answer changes.
 */
import { context } from "nsh";

export type MingliTextConversion = (text: string) => string;

export const MingliText = context<MingliTextConversion>((text) => text);
