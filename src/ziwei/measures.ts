/** What the board learns from its palaces once they are laid out: star frames for the arrows, and heights. */
import { type Bounds, computed, signal } from "nsh";
import { type ZiweiStarFrames, ziweiStarFrameKey } from "./arrows";

/** A palace's border and padding on one side: its stars' frames count from inside them. */
export const PALACE_INSET = 5;
/** Room between a palace's stars and its foot. */
const PALACE_GAP = 4;

export type ZiweiPalacePart = "stars" | "foot";

export function createStarFrames() {
	const frames = signal<ZiweiStarFrames>(new Map());
	const place = (branchIndex: number, star: string, { origin, size }: Bounds) => {
		const key = ziweiStarFrameKey(branchIndex, star);
		const next = { x: origin.x + PALACE_INSET, y: origin.y + PALACE_INSET, width: size.width, height: size.height };
		const known = frames().get(key);
		if (known && known.x === next.x && known.y === next.y && known.width === next.width && known.height === next.height) {
			return;
		}
		frames.set(new Map(frames()).set(key, next));
	};
	return { frames, place };
}

/** The height one palace needs so that its stars and its foot both show whole. */
export function createPalaceHeight() {
	const heights = signal<ReadonlyMap<string, number>>(new Map());
	const place = (branchIndex: number, part: ZiweiPalacePart, height: number) => {
		const key = `${branchIndex}:${part}`;
		if (heights().get(key) !== height) heights.set(new Map(heights()).set(key, height));
	};
	const partOf = (branchIndex: number, part: ZiweiPalacePart) => heights().get(`${branchIndex}:${part}`) ?? 0;
	const needed = computed(() =>
		Math.max(...Array.from({ length: 12 }, (_, index) => partOf(index, "stars") + partOf(index, "foot"))) +
		2 * PALACE_INSET +
		PALACE_GAP,
	);
	return { needed, place };
}
