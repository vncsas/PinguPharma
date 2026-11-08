import { useMemo } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Badge, Card, EmptyState, Icon } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

export default function History() {
  const q = useQuery({
    queryKey: ["my-reservations"],
    queryFn: () => portalApi.listReservations(),
  });

  const items = useMemo(
    () =>
      (q.data ?? [])
        .filter((r) => r.status === "FULFILLED" || r.status === "CANCELED" || r.status === "EXPIRED")
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [q.data],
  );

  const stats = useMemo(() => {
    const list = q.data ?? [];
    return {
      fulfilled: list.filter((r) => r.status === "FULFILLED").length,
      canceled: list.filter((r) => r.status === "CANCELED").length,
      expired: list.filter((r) => r.status === "EXPIRED").length,
    };
  }, [q.data]);

  return (
    <Screen title="Histórico" subtitle="Reservas já concluídas, canceladas ou expiradas." padded={false}>
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm }}
        ListHeaderComponent={
          items.length > 0 ? (
            <View style={styles.summary}>
              <StatCell icon="check" label="Retiradas" value={stats.fulfilled} tone="success" />
              <StatCell icon="x" label="Canceladas" value={stats.canceled} tone="danger" />
              <StatCell icon="clock" label="Expiradas" value={stats.expired} tone="neutral" />
            </View>
          ) : null
        }
        ListEmptyComponent={
          q.isLoading ? (
            <View style={styles.loader}>
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : (
            <EmptyState
              icon={<Icon name="clipboard" size={22} color={colors.brand} />}
              title="Sem histórico"
              subtitle="Suas reservas finalizadas aparecerão aqui."
            />
          )
        }
        renderItem={({ item }) => {
          const tone =
            item.status === "FULFILLED" ? "success" : item.status === "CANCELED" ? "danger" : "neutral";
          const label =
            item.status === "FULFILLED"
              ? "Retirada"
              : item.status === "CANCELED"
                ? "Cancelada"
                : "Expirada";
          return (
            <Card
              onPress={() =>
                router.push({ pathname: "/reservations/[id]", params: { id: item.id } })
              }
            >
              <View style={styles.row}>
                <View style={styles.icon}>
                  <Icon name="clipboard" size={18} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.product?.name ?? "Produto"}
                    </Text>
                    <Badge tone={tone} label={label} />
                  </View>
                  <Text style={styles.sub}>{item.ubs?.name ?? "UBS"}</Text>
                  <Text style={styles.meta}>
                    #{item.code} · qtd {item.quantity} · {fmt(item.createdAt)}
                  </Text>
                </View>
              </View>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

function StatCell({
  icon,
  label,
  value,
  tone,
}: {
  icon: any;
  label: string;
  value: number;
  tone: "success" | "danger" | "neutral";
}) {
  const bg =
    tone === "success" ? colors.successSoft : tone === "danger" ? colors.dangerSoft : colors.surfaceAlt;
  return (
    <View style={[styles.statCell, { backgroundColor: bg }]}>
      <Icon name={icon} size={18} color={colors.text} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { paddingVertical: spacing.xl, alignItems: "center" },
  summary: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  statCell: {
    flex: 1,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    gap: 4,
    alignItems: "center",
  },
  statValue: { ...typography.h1, color: colors.text },
  statLabel: { ...typography.tiny, color: colors.textMuted, textTransform: "uppercase" },
  row: { flexDirection: "row", gap: spacing.md, alignItems: "center" },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  name: { ...typography.bodyBold, color: colors.text, flex: 1 },
  sub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  meta: { ...typography.tiny, color: colors.textSubtle, marginTop: 2 },
});
