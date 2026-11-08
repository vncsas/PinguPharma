import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, Icon } from "@/components/ui";
import { colors, radius, shadow, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import type { ReservationStatus } from "@/features/portal/types";

const statusMap: Record<
  ReservationStatus,
  { label: string; tone: "warn" | "success" | "neutral" | "danger" }
> = {
  PENDING: { label: "Pendente", tone: "warn" },
  FULFILLED: { label: "Retirada", tone: "success" },
  EXPIRED: { label: "Expirada", tone: "neutral" },
  CANCELED: { label: "Cancelada", tone: "danger" },
};

type Filter = "ALL" | ReservationStatus;
const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "Todas" },
  { key: "PENDING", label: "Pendentes" },
  { key: "FULFILLED", label: "Retiradas" },
  { key: "EXPIRED", label: "Expiradas" },
  { key: "CANCELED", label: "Canceladas" },
];

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export default function Reservations() {
  const [filter, setFilter] = useState<Filter>("ALL");

  const allQ = useQuery({
    queryKey: ["my-reservations"],
    queryFn: () => portalApi.listReservations(),
  });

  const filteredQ = useQuery({
    queryKey: ["my-reservations", filter],
    queryFn: () => portalApi.listReservations(filter === "ALL" ? undefined : filter),
    enabled: filter !== "ALL",
  });

  const items = filter === "ALL" ? allQ.data ?? [] : filteredQ.data ?? [];
  const isLoading = filter === "ALL" ? allQ.isLoading : filteredQ.isLoading;
  const isRefetching = filter === "ALL" ? allQ.isRefetching : filteredQ.isRefetching;

  const stats = useMemo(() => {
    const list = allQ.data ?? [];
    return {
      pending: list.filter((r) => r.status === "PENDING").length,
      fulfilled: list.filter((r) => r.status === "FULFILLED").length,
      total: list.length,
    };
  }, [allQ.data]);

  const hasAny = (allQ.data ?? []).length > 0;

  async function onRefresh() {
    await allQ.refetch();
    if (filter !== "ALL") await filteredQ.refetch();
  }

  const Header = (
    <View>
      <Text style={styles.screenTitle}>Minhas reservas</Text>
      <Text style={styles.screenSubtitle}>Acompanhe suas retiradas em UBS.</Text>
      {hasAny && (
        <View style={styles.statsRow}>
          <StatMini icon="clock" label="Pendentes" value={stats.pending} />
          <StatMini icon="check" label="Retiradas" value={stats.fulfilled} />
          <StatMini icon="clipboard" label="Total" value={stats.total} />
        </View>
      )}
      {hasAny && (
        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={({ pressed }) => [
                styles.filter,
                filter === f.key && styles.filterActive,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <Screen padded={false}>
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.lg,
          paddingBottom: spacing.xl,
          gap: spacing.sm,
        }}
        ListHeaderComponent={Header}
        ListHeaderComponentStyle={{ marginBottom: spacing.md }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={colors.brand} />
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loader}>
              <ActivityIndicator color={colors.brand} />
            </View>
          ) : !hasAny ? (
            <EmptyBig />
          ) : (
            <View style={styles.emptyFilter}>
              <Text style={styles.emptyFilterText}>Nenhuma reserva neste filtro.</Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const s = statusMap[item.status];
          return (
            <Card
              onPress={() =>
                router.push({ pathname: "/reservations/[id]", params: { id: item.id } })
              }
            >
              <View style={styles.row}>
                <View style={styles.iconBubble}>
                  <Icon name="clipboard" size={18} color={colors.brand} />
                </View>
                <View style={styles.body}>
                  <View style={styles.titleRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.product?.name ?? "Produto"}
                    </Text>
                    <Badge tone={s.tone} label={s.label} />
                  </View>
                  <Text style={styles.sub}>{item.ubs?.name ?? "UBS"}</Text>
                  <View style={styles.metaRow}>
                    <Text style={styles.meta}>#{item.code}</Text>
                    <Text style={styles.metaDot}>•</Text>
                    <Text style={styles.meta}>qtd {item.quantity}</Text>
                    <Text style={styles.metaDot}>•</Text>
                    <Text style={styles.meta}>{formatDate(item.createdAt)}</Text>
                  </View>
                </View>
                <Icon name="chevron-right" color={colors.textSubtle} />
              </View>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

function EmptyBig() {
  return (
    <Card style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <Icon name="clipboard" size={28} color={colors.brand} />
      </View>
      <Text style={styles.emptyTitle}>Sua primeira reserva</Text>
      <Text style={styles.emptySub}>
        Busque um medicamento e reserve em uma UBS próxima. Depois é só apresentar o QR code na
        retirada.
      </Text>
      <Button
        title="Buscar medicamento"
        onPress={() => router.push("/(tabs)/home")}
        fullWidth
        leading={<Icon name="search" color="#fff" />}
      />
    </Card>
  );
}

function StatMini({
  icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: number;
}) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statIcon}>
        <Icon name={icon} size={16} color={colors.brand} />
      </View>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screenTitle: { ...typography.display, color: colors.text },
  screenSubtitle: { ...typography.body, color: colors.textMuted, marginTop: 4, marginBottom: spacing.lg },
  statsRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  statLabel: { ...typography.tiny, color: colors.textMuted, textTransform: "uppercase" },
  statValue: { ...typography.h1, color: colors.text },

  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  filter: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  filterActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  filterText: { ...typography.small, fontWeight: "600", color: colors.textSoft },
  filterTextActive: { color: "#fff" },

  loader: { paddingVertical: spacing.xl, alignItems: "center" },

  emptyFilter: { paddingVertical: spacing.xl, alignItems: "center" },
  emptyFilterText: { ...typography.body, color: colors.textMuted },

  emptyCard: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xl },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  emptyTitle: { ...typography.h1, color: colors.text, textAlign: "center" },
  emptySub: { ...typography.body, color: colors.textMuted, textAlign: "center", marginBottom: spacing.md, maxWidth: 300 },

  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  iconBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, gap: 2 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  name: { ...typography.bodyBold, color: colors.text, flex: 1 },
  sub: { ...typography.small, color: colors.textMuted },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  meta: { ...typography.tiny, color: colors.textSubtle },
  metaDot: { ...typography.tiny, color: colors.textSubtle },
});
