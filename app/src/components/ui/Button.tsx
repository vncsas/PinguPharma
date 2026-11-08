import { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from "react-native";
import { colors, radius, spacing, typography } from "../theme";

type Variant = "brand" | "secondary" | "danger" | "ghost";
type Size = "md" | "lg";

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  style?: ViewStyle;
  fullWidth?: boolean;
};

export function Button({
  title,
  onPress,
  variant = "brand",
  size = "md",
  disabled,
  loading,
  leading,
  trailing,
  style,
  fullWidth,
}: Props) {
  const palette = palettes[variant];
  const sizing = size === "lg" ? styles.lg : styles.md;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        sizing,
        { backgroundColor: palette.bg, borderColor: palette.border },
        pressed && !disabled && { opacity: 0.85 },
        (disabled || loading) && { opacity: 0.5 },
        fullWidth && { alignSelf: "stretch" },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <>
          {leading}
          <Text style={[styles.text, { color: palette.text }]}>{title}</Text>
          {trailing}
        </>
      )}
    </Pressable>
  );
}

const palettes = {
  brand: { bg: colors.brand, border: colors.brand, text: "#FFFFFF" },
  secondary: { bg: colors.surface, border: colors.border, text: colors.text },
  danger: { bg: colors.danger, border: colors.danger, text: "#FFFFFF" },
  ghost: { bg: "transparent", border: "transparent", text: colors.brand },
};

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  md: { paddingVertical: 12, paddingHorizontal: spacing.lg },
  lg: { paddingVertical: 16, paddingHorizontal: spacing.xl },
  text: { ...typography.bodyBold },
});
