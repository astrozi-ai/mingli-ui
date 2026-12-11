import { View } from "nsh";

/**
 * A value the view leaves out, for a host that presents missing values itself (gen-ui's `noValue`): drawn blank,
 * and screen readers hear `noValue`.
 */
export function MissingValue(props: { noValue: string; label: string; testID: string; class?: string }) {
	return (
		<View
			testID={props.testID}
			class={props.class ?? "min-h-4 min-w-4"}
			accessibilityLabel={props.label}
			accessibilityValue={{ text: props.noValue }}
		/>
	);
}
