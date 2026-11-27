import { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Badge, Card, EmptyState, Icon } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import type { ReservationStatus } from "@/features/portal/types";

type Filter = "ALL" | ReservationStatus;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "Todas" },
  { key: "PENDING", label: "Pendentes" },
  { key: "FULFILLED", label: "Retiradas" },
  { key: "CANCELED", label: "Canceladas" },
  { key: "EXPIRED", label: "Expiradas" },
];

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

export default function History() {
  const [filter, setFilter] = useState<Filter>("ALL");

  const q = useQuery({
    queryKey: ["my-reservations"],
    queryFn: () => portalApi.listReservations(),
  });

  const all = q.data ?? [];

  const stats = useMemo(
    () => ({
      pending: all.filter((r) => r.status === "PENDING").length,
      fulfilled: all.filter((r) => r.status === "FULFILLED").length,
      canceled: all.filter((r) => r.status === "CANCELED").length,
      expired: all.filter((r) => r.status === "EXPIRED").length,
      total: all.length,
    }),
    [all],
  );

  const items = useMemo(
    () =>
      all
        .filter((r) => filter === "ALL" || r.status === filter)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [all, filter],
  );

  return (
    <Screen title="Histórico" subtitle="Todas as suas reservas." padded={false}>
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm }}
        ListHeaderComponent={
          <View style={{ gap: spacing.md, marginBottom: spacing.md }}>
            {stats.total > 0 && (
              <View style={styles.summary}>
                <StatCell icon="clock" label="Pendentes" value={stats.pending} tone="warn" />
                <StatCell icon="check" label="Retiradas" value={stats.fulfilled} tone="success" />
                <StatCell icon="x" label="Canceladas" value={stats.canceled} tone="danger" />
                <StatCell icon="clock" label="Expiradas" value={stats.expired} tone="neutral" />
              </View>
            )}
            <View style={styles.chipRow}>
              {FILTERS.map((f) => {
                const active = f.key === filter;
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => setFilter(f.key)}
                    style={({ pressed }) => [
                      styles.chip,
                      active && styles.chipActive,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        ListEmptyComponent={
          q.isLoading ? (
            <View style={styles.loader}>
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : (
            <EmptyState
              icon={<Icon name="clipboard" size={22} color={colors.brand} />}
              title={filter === "ALL" ? "Sem reservas" : "Nenhuma nesse status"}
              subtitle={
                filter === "ALL"
                  ? "Suas reservas aparecerão aqui."
                  : "Tente outro filtro."
              }
            />
          )
        }
        renderItem={({ item }) => {
          const tone =
            item.status === "FULFILLED"
              ? "success"
              : item.status === "CANCELED"
                ? "danger"
                : item.status === "PENDING"
                  ? "warn"
                  : "neutral";
          const label =
            item.status === "FULFILLED"
              ? "Retirada"
              : item.status === "CANCELED"
                ? "Cancelada"
                : item.status === "PENDING"
                  ? "Pendente"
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
  tone: "success" | "danger" | "neutral" | "warn";
}) {
  const bg =
    tone === "success"
      ? colors.successSoft
      : tone === "danger"
        ? colors.dangerSoft
        : tone === "warn"
          ? colors.warningSoft
          : colors.surfaceAlt;
  return (
    <View style={[styles.statCell, { backgroundColor: bg }]}>
      <Icon name={icon} size={16} color={colors.text} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { paddingVertical: spacing.xl, alignItems: "center" },
  summary: { flexDirection: "row", gap: spacing.sm },
  statCell: {
    flex: 1,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: 4,
    gap: 2,
    alignItems: "center",
  },
  statValue: { ...typography.h2, color: colors.text },
  statLabel: { ...typography.tiny, color: colors.textMuted, textTransform: "uppercase" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { ...typography.small, color: colors.textSoft, fontWeight: "600" },
  chipTextActive: { color: "#fff" },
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
