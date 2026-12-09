import { Text, View } from "nsh";

export type BadgeVariant = "neutral" | "primary" | "life" | "body" | "laiyin";

const VARIANT_BOX: Record<BadgeVariant, string> = {
  neutral: "bg-muted border-border",
  primary: "bg-primary border-primary",
  life: "bg-palace-life border-palace-life",
  body: "bg-palace-body-wash border-palace-body",
  laiyin: "bg-palace-laiyin-wash border-palace-laiyin",
};

const VARIANT_TEXT: Record<BadgeVariant, string> = {
  neutral: "text-muted-foreground",
  primary: "text-primary-foreground",
  life: "text-primary-foreground",
  body: "text-palace-body",
  laiyin: "text-palace-laiyin",
};

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  compact?: boolean;
  testID?: string;
}

/** Compact semantic label pill used for palace anchors and chart metadata. */
export function Badge(props: BadgeProps) {
  const variant = () => props.variant ?? "neutral";
  return (
    <View
      testID={props.testID}
      class={`items-center justify-center rounded-sm border ${
        props.compact ? "px-1 py-px" : "px-2 py-0.5"
      } ${VARIANT_BOX[variant()]}`}
    >
      <Text
        class={`${
          props.compact ? "text-(length:--text-palace-badge) leading-3" : "text-xs leading-4"
        } font-semibold ${VARIANT_TEXT[variant()]}`}
      >
        {props.label}
      </Text>
    </View>
  );
}
