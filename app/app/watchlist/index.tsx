import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Screen } from "@/components/Screen";
import { Card, EmptyState, Icon } from "@/components/ui";
import { colors, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";

export default function Watchlist() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["watchlist"], queryFn: () => portalApi.listWatchlist() });

  const remove = useMutation({
    mutationFn: (productId: string) => portalApi.removeWatchlist(productId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["watchlist"] }),
    onError: (e: any) => Alert.alert("Erro", e?.message),
  });

  return (
    <Screen
      title="Avisos de reposição"
      subtitle="Receba uma notificação quando esses medicamentos voltarem."
    >
      <FlatList
        data={q.data ?? []}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm }}
        onRefresh={() => q.refetch()}
        refreshing={q.isRefetching}
        ListEmptyComponent={
          q.isLoading ? (
            <View style={styles.loader}>
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : (
            <EmptyState
              icon={<Icon name="bell" size={22} color={colors.brand} />}
              title="Nenhum aviso"
              subtitle="Adicione medicamentos para ser notificado."
            />
          )
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.iconBubble}>
              <Icon name="pill" size={18} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              {item.genericName && <Text style={styles.sub}>{item.genericName}</Text>}
            </View>
            <Pressable
              onPress={() => remove.mutate(item.id)}
              style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.7 }]}
            >
              <Icon name="trash" size={16} color={colors.danger} />
            </Pressable>
          </Card>
        )}
      />
    </Screen>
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
  removeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },
});
