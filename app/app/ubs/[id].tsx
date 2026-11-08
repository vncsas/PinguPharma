import { useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, EmptyState, Icon } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";

export default function UBSDetail() {
  const { id, productId } = useLocalSearchParams<{ id: string; productId?: string }>();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | undefined>(productId);

  const q = useQuery({
    queryKey: ["ubs", id],
    queryFn: () => portalApi.getUBS(id!),
    enabled: !!id,
  });

  const stock = useMemo(() => q.data?.stock.filter((s) => s.quantity > 0) ?? [], [q.data]);
  const selectedItem = stock.find((s) => s.productId === selected);

  const reserve = useMutation({
    mutationFn: () =>
      portalApi.createReservation({ ubsId: id!, productId: selected!, quantity: 1 }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["my-reservations"] });
      router.replace({ pathname: "/reservations/[id]", params: { id: r.id } });
    },
    onError: (e: any) => Alert.alert("Falha", e?.message ?? "Erro ao reservar"),
  });

  return (
    <Screen scroll padded={false}>
      <View style={styles.content}>
        {q.isLoading && (
          <View style={styles.loader}>
            <ActivityIndicator color={colors.brand} />
          </View>
        )}

        {q.data?.ubs && (
          <Card style={styles.header}>
            <View style={styles.headerRow}>
              <View style={styles.iconBubbleLg}>
                <Icon name="pin" size={22} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{q.data.ubs.name}</Text>
                <Text style={styles.sub}>{q.data.ubs.address}</Text>
                <Text style={styles.sub}>
                  {q.data.ubs.city}/{q.data.ubs.state}
                </Text>
                {q.data.ubs.openingHours && (
                  <View style={styles.hours}>
                    <Icon name="clock" size={14} color={colors.textMuted} />
                    <Text style={styles.hoursText}>{q.data.ubs.openingHours}</Text>
                  </View>
                )}
              </View>
            </View>
          </Card>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.section}>Estoque disponível</Text>
          <Badge tone="brand" label={`${stock.length} itens`} />
        </View>

        <FlatList
          data={stock}
          keyExtractor={(s) => s.productId}
          scrollEnabled={false}
          contentContainerStyle={{ gap: spacing.sm }}
          ListEmptyComponent={
            !q.isLoading ? (
              <EmptyState
                icon={<Icon name="pill" size={22} color={colors.brand} />}
                title="Sem itens disponíveis"
                subtitle="Volte depois para novas remessas."
              />
            ) : null
          }
          renderItem={({ item }) => {
            const active = item.productId === selected;
            return (
              <Card
                onPress={() => setSelected(item.productId)}
                style={[
                  styles.stockCard,
                  active && { borderColor: colors.brand, borderWidth: 2, backgroundColor: colors.brandSoft },
                ]}
              >
                <View style={styles.stockRow}>
                  <View style={styles.iconBubble}>
                    <Icon name="pill" size={18} color={colors.brand} />
                  </View>
                  <Text style={styles.stockName}>{item.productName}</Text>
                  <View style={styles.qtyChip}>
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                  </View>
                </View>
              </Card>
            );
          }}
        />
      </View>

      {selectedItem && (
        <View style={styles.footer}>
          <Button
            title={reserve.isPending ? "Reservando…" : `Reservar ${selectedItem.productName}`}
            onPress={() => reserve.mutate()}
            loading={reserve.isPending}
            size="lg"
            fullWidth
            leading={!reserve.isPending ? <Icon name="check" color="#fff" /> : undefined}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 120 },
  loader: { paddingVertical: spacing.xl, alignItems: "center" },
  header: { padding: spacing.lg },
  headerRow: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  iconBubbleLg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...typography.h1, color: colors.text },
  sub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  hours: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  hoursText: { ...typography.small, color: colors.textMuted },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.md,
  },
  section: { ...typography.h2, color: colors.text },
  stockCard: { padding: spacing.md },
  stockRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  stockName: { ...typography.bodyBold, color: colors.text, flex: 1 },
  qtyChip: {
    backgroundColor: colors.brand,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    minWidth: 36,
    alignItems: "center",
  },
  qtyText: { color: "#fff", ...typography.small, fontWeight: "700" },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
