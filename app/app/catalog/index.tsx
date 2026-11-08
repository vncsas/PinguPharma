import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Badge, Card, EmptyState, Icon, Input } from "@/components/ui";
import { colors, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";

const LETTERS = ["A", "B", "C", "D", "E", "I", "L", "M", "O", "P", "S"] as const;

function useDebounced<T>(value: T, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export default function Catalog() {
  const [q, setQ] = useState("");
  const [letter, setLetter] = useState<string | null>(null);
  const debounced = useDebounced(q);
  const term = letter ?? debounced;

  const search = useQuery({
    queryKey: ["medications", term],
    queryFn: () => portalApi.searchMedications(term),
    enabled: term.trim().length >= 1,
  });

  const items = useMemo(() => search.data ?? [], [search.data]);

  return (
    <Screen title="Catálogo" subtitle="Explore medicamentos disponíveis na rede." padded={false}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
        <Input
          placeholder="Buscar por nome ou princípio ativo"
          value={q}
          onChangeText={(t) => {
            setQ(t);
            setLetter(null);
          }}
          leading={<Icon name="search" size={16} />}
          autoCorrect={false}
          autoCapitalize="none"
        />

        <View style={styles.letters}>
          {LETTERS.map((l) => (
            <Pressable
              key={l}
              onPress={() => {
                setLetter((cur) => (cur === l ? null : l));
                setQ("");
              }}
              style={({ pressed }) => [
                styles.letter,
                letter === l && styles.letterActive,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text style={[styles.letterText, letter === l && styles.letterTextActive]}>{l}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: spacing.xl,
          gap: spacing.sm,
        }}
        ListEmptyComponent={
          term.trim().length < 1 ? (
            <EmptyState
              icon={<Icon name="pill" size={22} color={colors.brand} />}
              title="Explore medicamentos"
              subtitle="Digite ao menos 1 letra ou toque numa inicial."
            />
          ) : search.isLoading ? (
            <View style={styles.loader}>
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : (
            <EmptyState
              icon={<Icon name="pill" size={22} color={colors.brand} />}
              title="Nenhum resultado"
              subtitle="Tente outro termo."
            />
          )
        }
        renderItem={({ item }) => (
          <Card
            onPress={() =>
              router.push({ pathname: "/(tabs)/ubs", params: { productId: item.id } })
            }
          >
            <View style={styles.row}>
              <View style={styles.icon}>
                <Icon name="pill" size={18} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                {item.genericName && <Text style={styles.sub}>{item.genericName}</Text>}
                <View style={styles.meta}>
                  <Badge tone="brand" label={`SKU ${item.sku}`} />
                </View>
              </View>
              <Icon name="chevron-right" color={colors.textSubtle} />
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { paddingVertical: spacing.xl, alignItems: "center" },
  letters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  letter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  letterActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  letterText: { ...typography.small, fontWeight: "700", color: colors.textSoft },
  letterTextActive: { color: "#fff" },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { ...typography.bodyBold, color: colors.text },
  sub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  meta: { flexDirection: "row", gap: 4, marginTop: 6 },
});
