/** Paging of the fortune table's 大运 and 流月 rows (ported from AstroZi `timing-selector`). */

const PAGE_SIZE = 9;
const NEXT_PAGE_START = 3;
const DAYUN_FIRST_PAGE_SIZE = 8;

function pageItems<T>(items: readonly T[], page: number, firstPageSize = PAGE_SIZE): T[] {
	if (page === 0) return items.slice(0, firstPageSize);
	return items.slice(NEXT_PAGE_START, NEXT_PAGE_START + PAGE_SIZE);
}

/** 大运: eight on page 0 (beside 小运), nine from the fourth on page 1. */
export function dayunPageItems<T>(items: readonly T[], page: number): T[] {
	return pageItems(items, page, DAYUN_FIRST_PAGE_SIZE);
}

/** 流月: months 1–9 on page 0, months 4–12 on page 1. */
export function liuyuePageItems<T>(items: readonly T[], page: number): T[] {
	return pageItems(items, page);
}
