import { Text, View } from "nsh";
import { Button } from "nsh/base";
import { PRESS_TRANSITION } from "../theme/motion";

export interface SegmentedOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly testID?: string;
}

export interface SegmentedSwitchProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  testID?: string;
}

/** Accessible segmented control with semantic surfaces, hover wash, press scale, and keyboard focus ring. */
export function SegmentedSwitch<T extends string>(props: SegmentedSwitchProps<T>) {
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      class="flex-row items-center gap-1 rounded-(--radius) border border-border bg-muted p-1"
    >
      <Each of={props.options} key={(option) => option.value}>
        {(option) => {
          const active = () => option().value === props.value;
          return (
            <Button
              testID={option().testID}
              selected={active()}
              accessibilityLabel={option().label}
              onPress={() => props.onChange(option().value)}
              class={`flex-1 items-center justify-center rounded-md px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-ring ${PRESS_TRANSITION} ${
                active()
                  ? "bg-primary shadow-xs"
                  : "bg-transparent hover:bg-accent active:bg-accent"
              }`}
            >
              <Text
                class={`text-xs font-semibold ${
                  active() ? "text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {option().label}
              </Text>
            </Button>
          );
        }}
      </Each>
    </View>
  );
}
