import type { JSX } from "nsh";
import { Text, View } from "nsh";

export interface SectionCardProps {
  title?: string;
  subtitle?: string;
  trailing?: JSX.Element;
  class?: string;
  testID?: string;
  children?: JSX.Element;
}

/** Shared card surface for mingli charts and panels. */
export function SectionCard(props: SectionCardProps) {
  return (
    <View
      testID={props.testID}
      class={`rounded-(--radius-card) border border-border bg-card p-4 ${props.class ?? ""}`}
    >
      <If when={Boolean(props.title || props.subtitle || props.trailing)}>
        <View class="mb-3 flex-row items-center justify-between gap-3">
          <View class="flex-1 gap-0.5">
            <If when={Boolean(props.title)}>
              <Text class="text-sm font-semibold text-card-foreground">{props.title}</Text>
            </If>
            <If when={Boolean(props.subtitle)}>
              <Text class="text-xs text-muted-foreground">{props.subtitle}</Text>
            </If>
          </View>
          <If when={Boolean(props.trailing)}>{props.trailing}</If>
        </View>
      </If>
      {props.children}
    </View>
  );
}
