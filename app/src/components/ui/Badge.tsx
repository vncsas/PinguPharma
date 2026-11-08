import { StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing, typography } from "../theme";

type Tone = "brand" | "success" | "warn" | "danger" | "neutral";
type Props = { tone?: Tone; label: string };

const tones: Record<Tone, { bg: string; fg: string }> = {
  brand: { bg: colors.brandSoft, fg: colors.brandDark },
  success: { bg: colors.successSoft, fg: "#0F7A48" },
  warn: { bg: colors.warningSoft, fg: "#8A6D11" },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
  neutral: { bg: colors.surfaceAlt, fg: colors.textMuted },
};

export function Badge({ tone = "neutral", label }: Props) {
  const t = tones[tone];
  return (
    <View style={[styles.base, { backgroundColor: t.bg }]}>
      <Text style={[styles.text, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  text: { ...typography.tiny, textTransform: "uppercase" },
});
