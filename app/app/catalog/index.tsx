import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Badge, Card, EmptyState, Icon, Input } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";

type Med = {
  id: string;
  name: string;
  genericName: string | null;
  sku: string;
  totalUbsCount: number;
  availableUbsCount: number;
  totalUbsQuantity: number;
};

type SortBy = "name" | "availability";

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
  const [sort, setSort] = useState<SortBy>("name");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const debounced = useDebounced(q);

  const search = useQuery({
    queryKey: ["medications", debounced],
    queryFn: () => portalApi.searchMedications(debounced) as Promise<Med[]>,
    staleTime: 30_000,
  });

  const items = useMemo(() => {
    let arr = (search.data as Med[] | undefined) ?? [];
    if (onlyAvailable) arr = arr.filter((m) => m.availableUbsCount > 0);
    arr = [...arr];
    if (sort === "availability") {
      arr.sort((a, b) => b.availableUbsCount - a.availableUbsCount || a.name.localeCompare(b.name));
    } else {
      arr.sort((a, b) => a.name.localeCompare(b.name));
    }
    return arr;
  }, [search.data, sort, onlyAvailable]);

  const totalShown = items.length;
  const totalAvailable = items.filter((m) => m.availableUbsCount > 0).length;

  return (
    <Screen title="Catálogo" subtitle="Medicamentos disponíveis na rede." padded={false}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
        <Input
          placeholder="Buscar por nome ou princípio ativo"
          value={q}
          onChangeText={setQ}
          leading={<Icon name="search" size={16} />}
          autoCorrect={false}
          autoCapitalize="none"
        />

        <View style={styles.filterRow}>
          <Pressable
            onPress={() => setOnlyAvailable((v) => !v)}
            style={({ pressed }) => [
              styles.chip,
              onlyAvailable && styles.chipActive,
              pressed && { opacity: 0.8 },
            ]}
          >
            <Icon
              name="check"
              size={12}
              color={onlyAvailable ? "#fff" : colors.textMuted}
            />
            <Text style={[styles.chipText, onlyAvailable && styles.chipTextActive]}>
              Com estoque
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSort(sort === "name" ? "availability" : "name")}
            style={({ pressed }) => [styles.chip, pressed && { opacity: 0.8 }]}
          >
            <Icon name="arrow-right" size={12} color={colors.textMuted} />
            <Text style={styles.chipText}>
              Ordenar: {sort === "name" ? "A-Z" : "Mais disponíveis"}
            </Text>
          </Pressable>
        </View>

        {!search.isLoading && totalShown > 0 && (
          <Text style={styles.summary}>
            {totalShown} medicamento{totalShown === 1 ? "" : "s"} · {totalAvailable} com estoque
          </Text>
        )}
      </View>

      <FlatList
        data={items}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: spacing.xl,
          gap: spacing.sm,
        }}
        ListEmptyComponent={
          search.isLoading ? (
            <View style={styles.loader}>
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : (
            <EmptyState
              icon={<Icon name="pill" size={22} color={colors.brand} />}
              title={q ? "Nenhum resultado" : "Catálogo vazio"}
              subtitle={q ? "Tente outro termo." : "Nenhum medicamento cadastrado."}
            />
          )
        }
        renderItem={({ item }) => {
          const hasStock = item.availableUbsCount > 0;
          return (
            <Card
              onPress={() =>
                router.push({ pathname: "/(tabs)/ubs", params: { productId: item.id } })
              }
            >
              <View style={styles.row}>
                <View style={[styles.icon, !hasStock && styles.iconMuted]}>
                  <Icon name="pill" size={20} color={hasStock ? colors.brand : colors.textMuted} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
                  {item.genericName && (
                    <Text style={styles.sub} numberOfLines={1}>{item.genericName}</Text>
                  )}
                  <View style={styles.badgeRow}>
                    {hasStock ? (
                      <Badge
                        tone="success"
                        label={`${item.availableUbsCount} UBS com estoque`}
                      />
                    ) : (
                      <Badge tone="danger" label="Sem estoque" />
                    )}
                    {hasStock && item.totalUbsQuantity > 0 && (
                      <Text style={styles.qty}>{item.totalUbsQuantity} unid.</Text>
                    )}
                  </View>
                </View>
                <View style={styles.ctaCol}>
                  <Icon name="chevron-right" color={colors.textSubtle} />
                  <Text style={styles.ctaText}>Ver UBS</Text>
                </View>
              </View>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { paddingVertical: spacing.xl, alignItems: "center" },
  filterRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { ...typography.small, fontWeight: "600", color: colors.textSoft },
  chipTextActive: { color: "#fff" },
  summary: { ...typography.small, color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconMuted: { backgroundColor: colors.surfaceAlt },
  name: { ...typography.bodyBold, color: colors.text },
  sub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" },
  qty: { ...typography.tiny, color: colors.textMuted },
  ctaCol: { alignItems: "center", gap: 2 },
  ctaText: { ...typography.tiny, color: colors.textSubtle },
});
