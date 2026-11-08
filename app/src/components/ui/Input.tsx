import { ReactNode, forwardRef } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { colors, radius, spacing, typography } from "../theme";

type Props = TextInputProps & {
  label?: string;
  error?: string;
  helper?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
};

export const Input = forwardRef<TextInput, Props>(function Input(
  { label, error, helper, leading, trailing, style, ...rest },
  ref
) {
  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.field,
          error && { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
        ]}
      >
        {leading && <View style={styles.icon}>{leading}</View>}
        <TextInput
          ref={ref}
          style={[styles.input, style]}
          placeholderTextColor={colors.textSubtle}
          selectionColor={colors.brand}
          {...rest}
        />
        {trailing && <View style={styles.icon}>{trailing}</View>}
      </View>
      {(error || helper) && (
        <Text style={[styles.helper, error && { color: colors.danger }]}>
          {error ?? helper}
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  label: { ...typography.small, fontWeight: "600", color: colors.textSoft },
  field: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    paddingVertical: 10,
  },
  icon: { paddingHorizontal: 4 },
  helper: { ...typography.small, color: colors.textMuted, marginTop: 2 },
});
