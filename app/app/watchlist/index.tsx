import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, EmptyState, Icon, Input } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import type { Product } from "@/features/portal/types";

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
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);

  useEffect(() => {
    Location.getForegroundPermissionsAsync().then(async (p) => {
      if (p.status === "granted") {
        try {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const list = useQuery({ queryKey: ["watchlist"], queryFn: () => portalApi.listWatchlist() });

  const availability = useQueries({
    queries: (list.data ?? []).map((p) => ({
      queryKey: ["nearbyUBS", coords?.lat, coords?.lon, p.id, 50, true],
      queryFn: () =>
        portalApi.nearbyUBS({
          lat: coords!.lat,
          lon: coords!.lon,
          productId: p.id,
          radiusKm: 50,
          onlyInStock: true,
        }),
      enabled: !!coords,
      staleTime: 60_000,
    })),
  });

  const remove = useMutation({
    mutationFn: (productId: string) => portalApi.removeWatchlist(productId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["watchlist"] }),
    onError: (e: Error) => Alert.alert("Erro", e?.message),
  });

  return (
    <Screen
      title="Avisos de reposição"
      subtitle="Receba uma notificação quando esses medicamentos voltarem."
    >
      <View style={{ marginBottom: spacing.sm }}>
        <Button
          title={showAdd ? "Fechar busca" : "Adicionar medicamento"}
          onPress={() => setShowAdd((v) => !v)}
          variant={showAdd ? "secondary" : "primary"}
          fullWidth
          leading={<Icon name={showAdd ? "x" : "plus"} color={showAdd ? colors.text : "#fff"} />}
        />
      </View>

      {showAdd && (
        <AddPanel
          watched={new Set((list.data ?? []).map((p) => p.id))}
          onAdded={() => qc.invalidateQueries({ queryKey: ["watchlist"] })}
        />
      )}

      <FlatList
        data={list.data ?? []}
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
        renderItem={({ item, index }) => {
          const avail = availability[index];
          const count = (avail?.data ?? []).length;
          return (
            <Card style={styles.card}>
              <View style={styles.iconBubble}>
                <Icon name="pill" size={18} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                {item.genericName && <Text style={styles.sub}>{item.genericName}</Text>}
                {coords && (
                  <View style={{ marginTop: 6 }}>
                    {avail?.isLoading ? (
                      <Text style={styles.availNeutral}>Verificando disponibilidade…</Text>
                    ) : count > 0 ? (
                      <Pressable
                        onPress={() =>
                          router.push({ pathname: "/(tabs)/ubs", params: { productId: item.id } })
                        }
                      >
                        <Badge tone="success" label={`Disponível em ${count} UBS`} />
                      </Pressable>
                    ) : (
                      <Badge tone="neutral" label="Sem estoque próximo" />
                    )}
                  </View>
                )}
              </View>
              <Pressable
                onPress={() => remove.mutate(item.id)}
                style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.7 }]}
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
    enabled: debounced.trim().length >= 2,
  });

  const add = useMutation({
    mutationFn: (productId: string) => portalApi.addWatchlist(productId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["watchlist"] });
      onAdded();
    },
    onError: (e: Error) => Alert.alert("Erro", e?.message),
  });

  const results = useMemo(() => search.data ?? [], [search.data]);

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
      {debounced.trim().length < 2 ? (
        <Text style={styles.addHint}>Digite ao menos 2 letras para buscar.</Text>
      ) : search.isLoading ? (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : results.length === 0 ? (
        <Text style={styles.addHint}>Nenhum resultado.</Text>
      ) : (
        <View style={{ gap: 6, marginTop: 10 }}>
          {results.slice(0, 6).map((p: Product) => {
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
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { ...typography.bodyBold, color: colors.text },
  sub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  availNeutral: { ...typography.tiny, color: colors.textSubtle },
  removeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
