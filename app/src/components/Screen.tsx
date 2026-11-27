import { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, spacing, typography } from "./theme";

type Props = {
  children: ReactNode;
  style?: ViewStyle;
  title?: string;
  subtitle?: string;
  scroll?: boolean;
  padded?: boolean;
};

export function Screen({ children, style, title, subtitle, scroll, padded = true }: Props) {
  const header = (title || subtitle) ? (
    <View style={[styles.header, !padded && styles.headerPad]}>
      {title && <Text style={styles.title}>{title}</Text>}
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  ) : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[padded && styles.inner, style]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, padded && styles.inner, style]}>
          {header}
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  inner: { padding: spacing.lg, flexGrow: 1 },
  header: { marginBottom: spacing.lg, gap: 4 },
  headerPad: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  title: { ...typography.display, color: colors.text },
  subtitle: { ...typography.body, color: colors.textMuted },
});
