import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, EmptyState, Icon, Input } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";

type WatchItem = {
  id: string;
  name: string;
  genericName: string | null;
  sku: string;
  watchedAt: string;
  availableUbsCount: number;
  totalUbsCount: number;
  totalUbsQuantity: number;
};

function useDebounced<T>(value: T, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export default function Watchlist() {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);

  const list = useQuery({
    queryKey: ["watchlist"],
    queryFn: () => portalApi.listWatchlist() as Promise<WatchItem[]>,
  });

  const remove = useMutation({
    mutationFn: (productId: string) => portalApi.removeWatchlist(productId),
    onMutate: async (productId) => {
      await qc.cancelQueries({ queryKey: ["watchlist"] });
      const prev = qc.getQueryData<WatchItem[]>(["watchlist"]) ?? [];
      qc.setQueryData<WatchItem[]>(["watchlist"], prev.filter((p) => p.id !== productId));
      return { prev };
    },
    onError: (e: Error, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["watchlist"], ctx.prev);
      Alert.alert("Erro", e?.message ?? "Falha ao remover aviso.");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["watchlist"] }),
  });

  function confirmRemove(item: WatchItem) {
    Alert.alert("Remover aviso", `Parar de monitorar ${item.name}?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () => remove.mutate(item.id),
      },
    ]);
  }

  const items = list.data ?? [];
  const available = items.filter((p) => p.availableUbsCount > 0).length;

  return (
    <Screen
      title="Avisos de reposição"
      subtitle="Receba uma notificação quando esses medicamentos voltarem."
    >
      {items.length > 0 && (
        <View style={styles.summary}>
          <Text style={styles.summaryText}>
            {items.length} monitorado{items.length === 1 ? "" : "s"} · {available} com estoque agora
          </Text>
        </View>
      )}

      <View style={{ marginBottom: spacing.sm }}>
        <Button
          title={showAdd ? "Fechar busca" : "Adicionar medicamento"}
          onPress={() => setShowAdd((v) => !v)}
          variant={showAdd ? "secondary" : "brand"}
          fullWidth
          leading={<Icon name={showAdd ? "x" : "plus"} color={showAdd ? colors.text : "#fff"} />}
        />
      </View>

      {showAdd && (
        <AddPanel
          watched={new Set(items.map((p) => p.id))}
          onAdded={() => qc.invalidateQueries({ queryKey: ["watchlist"] })}
        />
      )}

      <FlatList
        data={items}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm }}
        onRefresh={() => list.refetch()}
        refreshing={list.isRefetching}
        ListEmptyComponent={
          list.isLoading ? (
            <View style={styles.loader}>
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : (
            <EmptyState
              icon={<Icon name="bell" size={22} color={colors.brand} />}
              title="Nenhum aviso"
              subtitle="Toque em 'Adicionar medicamento' para começar."
            />
          )
        }
        renderItem={({ item }) => {
          const hasStock = item.availableUbsCount > 0;
          return (
            <Card style={styles.card}>
              <View style={[styles.iconBubble, !hasStock && styles.iconBubbleMuted]}>
                <Icon name="pill" size={18} color={hasStock ? colors.brand : colors.textMuted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                {item.genericName && <Text style={styles.sub}>{item.genericName}</Text>}
                <View style={styles.badgeRow}>
                  {hasStock ? (
                    <Pressable
                      onPress={() =>
                        router.push({ pathname: "/(tabs)/ubs", params: { productId: item.id } })
                      }
                    >
                      <Badge tone="success" label={`${item.availableUbsCount} UBS com estoque`} />
                    </Pressable>
                  ) : (
                    <Badge tone="neutral" label="Sem estoque na rede" />
                  )}
                  {hasStock && item.totalUbsQuantity > 0 && (
                    <Text style={styles.qty}>{item.totalUbsQuantity} unid.</Text>
                  )}
                </View>
              </View>
              <Pressable
                onPress={() => confirmRemove(item)}
                hitSlop={8}
                style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.6 }]}
              >
                <Icon name="trash" size={16} color={colors.danger} />
              </Pressable>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

function AddPanel({
  watched,
  onAdded,
}: {
  watched: Set<string>;
  onAdded: () => void;
}) {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const debounced = useDebounced(q);

  const search = useQuery({
    queryKey: ["medications", debounced],
    queryFn: () => portalApi.searchMedications(debounced),
    staleTime: 30_000,
  });

  const add = useMutation({
    mutationFn: (productId: string) => portalApi.addWatchlist(productId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["watchlist"] });
      onAdded();
    },
    onError: (e: Error) => Alert.alert("Erro", e?.message ?? "Falha ao adicionar."),
  });

  const results = useMemo(() => (search.data ?? []).slice(0, 10), [search.data]);

  return (
    <Card style={styles.addCard}>
      <Input
        placeholder="Buscar medicamento"
        value={q}
        onChangeText={setQ}
        leading={<Icon name="search" size={16} />}
        autoCorrect={false}
        autoCapitalize="none"
      />
      {search.isLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : results.length === 0 ? (
        <Text style={styles.addHint}>Nenhum resultado.</Text>
      ) : (
        <View style={{ gap: 6, marginTop: 10 }}>
          {results.map((p: any) => {
            const already = watched.has(p.id);
            return (
              <View key={p.id} style={styles.addRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addName}>{p.name}</Text>
                  {p.genericName && <Text style={styles.addSub}>{p.genericName}</Text>}
                </View>
                <Pressable
                  disabled={already || add.isPending}
                  onPress={() => add.mutate(p.id)}
                  style={({ pressed }) => [
                    styles.addBtn,
                    already && styles.addBtnDone,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Icon name={already ? "check" : "plus"} size={14} color="#fff" />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  loader: { paddingVertical: spacing.xl, alignItems: "center" },
  summary: {
    backgroundColor: colors.brandSoft,
    padding: spacing.sm,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    alignItems: "center",
  },
  summaryText: { ...typography.small, color: colors.brandDark, fontWeight: "600" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBubbleMuted: { backgroundColor: colors.surfaceAlt },
  name: { ...typography.bodyBold, color: colors.text },
  sub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6, flexWrap: "wrap" },
  qty: { ...typography.tiny, color: colors.textMuted },
  removeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },

  addCard: { padding: spacing.md, gap: 8 },
  addHint: { ...typography.small, color: colors.textMuted, textAlign: "center", paddingVertical: spacing.sm },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  addName: { ...typography.bodyBold, color: colors.text, fontSize: 14 },
  addSub: { ...typography.tiny, color: colors.textMuted, marginTop: 2 },
  addBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.brand,
  },
  addBtnDone: { backgroundColor: colors.success },
});
