import type { BirthCalendar, CalendarMonth } from "@iching/core/calendar";

/** `monthsOf` and `shichenOf` from `@iching/core/calendar`, bundled by `scripts/prepare-example.ts`. */
export declare function monthsOf(calendar: BirthCalendar, year: number): CalendarMonth[];
export declare function shichenOf(hour: number): string;
