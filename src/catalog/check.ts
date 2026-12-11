/**
 * Closed checks over JSON values. A `Check<T>` accepts exactly the values of `T`: `object<T>()` takes one check for
 * every key of `T` (an `@iching` field added or removed fails `nsh check` here) and rejects any other key, and
 * `literals<T>()` must list every member of a string union. Runs in Node, Bun, workerd and NSH: no imports.
 */

/** Returns why `raw` is not a `T`, or `undefined` when it is. `path` is the JSON Pointer of `raw`. */
export type Check<T> = ((raw: unknown, path: string) => string | undefined) & { readonly __type?: T };

const describe = (raw: unknown) => (raw === null ? "null" : Array.isArray(raw) ? "array" : typeof raw);
const at = (path: string) => path || "/";
const escape = (key: string) => key.replace(/~/g, "~0").replace(/\//g, "~1");
const isRecord = (raw: unknown): raw is Record<string, unknown> =>
	typeof raw === "object" && raw !== null && !Array.isArray(raw);

export const string: Check<string> = (raw, path) =>
	typeof raw === "string" ? undefined : `${at(path)}: expected a string, got ${describe(raw)}`;

export const boolean: Check<boolean> = (raw, path) =>
	typeof raw === "boolean" ? undefined : `${at(path)}: expected a boolean, got ${describe(raw)}`;

export const number: Check<number> = (raw, path) =>
	typeof raw === "number" && Number.isFinite(raw) ? undefined : `${at(path)}: expected a finite number, got ${describe(raw)}`;

export const integer: Check<number> = (raw, path) =>
	typeof raw === "number" && Number.isInteger(raw) ? undefined : `${at(path)}: expected an integer, got ${describe(raw)}`;

export function literal<const T extends string | number>(value: T): Check<T> {
	return (raw, path) => (raw === value ? undefined : `${at(path)}: expected ${JSON.stringify(value)}`);
}

/** Every member of the string union `T`, each once: `literals<StemName>()(["甲", …])`. */
export function literals<T extends string>() {
	return <const V extends readonly T[]>(
		values: V & ([T] extends [V[number]] ? unknown : { readonly missing: Exclude<T, V[number]> }),
	): Check<T> => {
		const allowed = new Set<unknown>(values);
		return (raw, path) => (allowed.has(raw) ? undefined : `${at(path)}: ${JSON.stringify(raw)} is not one of ${values.join(" ")}`);
	};
}

export function nullable<T>(check: Check<T>): Check<T | null> {
	return (raw, path) => (raw === null ? undefined : check(raw, path));
}

const OPTIONAL = Symbol("optional");
type Optional<T> = Check<T | undefined> & { readonly [OPTIONAL]: true };

/** A key that may be left out (`key?: T`). */
export function optional<T>(check: Check<T>): Optional<T> {
	const run: Check<T | undefined> = (raw, path) => (raw === undefined ? undefined : check(raw, path));
	return Object.assign(run, { [OPTIONAL]: true as const });
}

export type Shape<T> = { readonly [K in keyof T]-?: Check<T[K]> };

/** A closed object: each key of `shape`, required unless `optional`, and no other key. */
export function object<T extends object>(shape: Shape<T>, rule?: (value: T, path: string) => string | undefined): Check<T> {
	const entries = Object.entries(shape) as [string, Check<unknown>][];
	const keys = new Set(entries.map(([key]) => key));
	return (raw, path) => {
		if (!isRecord(raw)) return `${at(path)}: expected an object, got ${describe(raw)}`;
		for (const key of Object.keys(raw)) {
			if (!keys.has(key)) return `${path}/${escape(key)}: unexpected key`;
		}
		for (const [key, check] of entries) {
			const child = `${path}/${escape(key)}`;
			if (!Object.hasOwn(raw, key)) {
				if (OPTIONAL in check) continue;
				return `${child}: missing`;
			}
			const error = check(raw[key], child);
			if (error) return error;
		}
		return rule?.(raw as T, path);
	};
}

/** An array of `item`s, with `length` items when given. */
export function array<T>(item: Check<T>, length?: number): Check<T[]> {
	return (raw, path) => {
		if (!Array.isArray(raw)) return `${at(path)}: expected an array, got ${describe(raw)}`;
		if (length !== undefined && raw.length !== length) return `${at(path)}: expected ${length} items, got ${raw.length}`;
		for (let index = 0; index < raw.length; index += 1) {
			const error = item(raw[index], `${path}/${index}`);
			if (error) return error;
		}
		return undefined;
	};
}

/** A fixed-length tuple of `T`. */
export function tuple<const T extends readonly unknown[]>(items: { readonly [I in keyof T]: Check<T[I]> }): Check<T> {
	const checks = items as readonly Check<unknown>[];
	return (raw, path) => {
		if (!Array.isArray(raw)) return `${at(path)}: expected an array, got ${describe(raw)}`;
		if (raw.length !== checks.length) return `${at(path)}: expected ${checks.length} items, got ${raw.length}`;
		for (let index = 0; index < checks.length; index += 1) {
			const error = checks[index]!(raw[index], `${path}/${index}`);
			if (error) return error;
		}
		return undefined;
	};
}

/** A closed record over every member of the string union `K`: `record<BaziPaipanColumnKey>()([…], value)`. */
export function record<K extends string>() {
	return <const V extends readonly K[], T>(
		keys: V & ([K] extends [V[number]] ? unknown : { readonly missing: Exclude<K, V[number]> }),
		value: Check<T>,
	): Check<Record<K, T>> => {
		const allowed = new Set<string>(keys);
		return (raw, path) => {
			if (!isRecord(raw)) return `${at(path)}: expected an object, got ${describe(raw)}`;
			for (const key of Object.keys(raw)) {
				if (!allowed.has(key)) return `${path}/${escape(key)}: unexpected key`;
			}
			for (const key of keys) {
				const child = `${path}/${escape(key)}`;
				if (!Object.hasOwn(raw, key)) return `${child}: missing`;
				const error = value(raw[key], child);
				if (error) return error;
			}
			return undefined;
		};
	};
}

/** An object with any string keys, each holding a `V`. */
export function dictionary<V>(value: Check<V>): Check<Record<string, V>> {
	return (raw, path) => {
		if (!isRecord(raw)) return `${at(path)}: expected an object, got ${describe(raw)}`;
		for (const [key, child] of Object.entries(raw)) {
			const error = value(child, `${path}/${escape(key)}`);
			if (error) return error;
		}
		return undefined;
	};
}

/** Either of two checks: the first error is reported when both fail. */
export function either<A, B>(first: Check<A>, second: Check<B>): Check<A | B> {
	return (raw, path) => {
		const error = first(raw, path);
		return error === undefined || second(raw, path) === undefined ? undefined : error;
	};
}
