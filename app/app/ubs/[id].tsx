import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Screen } from "@/components/Screen";
import { Badge, Button, EmptyState, Icon } from "@/components/ui";
import { colors, radius, shadow, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import { prefs } from "@/lib/auth";

function isOpenNow(openingHours: string | null): boolean | null {
  if (!openingHours) return null;
  const m = openingHours.match(/(\d{1,2})[:h](\d{2})?\s*[-–às]+\s*(\d{1,2})[:h](\d{2})?/i);
  if (!m) return null;
  const [, sh, sm, eh, em] = m;
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const start = parseInt(sh, 10) * 60 + parseInt(sm ?? "0", 10);
  const end = parseInt(eh, 10) * 60 + parseInt(em ?? "0", 10);
  return mins >= start && mins <= end;
}

export default function UBSDetail() {
  const { id, productId } = useLocalSearchParams<{ id: string; productId?: string }>();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | undefined>(productId);
  const [quantity, setQuantity] = useState(1);
  const [isFav, setIsFav] = useState(false);

  useEffect(() => {
    prefs.get().then((p) => {
      if (p.favoriteUbsIds?.includes(id ?? "")) setIsFav(true);
    });
  }, [id]);

  async function toggleFavorite() {
    const p = await prefs.get();
    const current = new Set(p.favoriteUbsIds ?? []);
    if (current.has(id!)) {
      current.delete(id!);
      setIsFav(false);
    } else {
      current.add(id!);
      setIsFav(true);
    }
    await prefs.set({ favoriteUbsIds: Array.from(current) });
  }

  const q = useQuery({
    queryKey: ["ubs", id],
    queryFn: () => portalApi.getUBS(id!),
    enabled: !!id,
  });

  const watchlist = useQuery({
    queryKey: ["watchlist"],
    queryFn: () => portalApi.listWatchlist(),
  });
  const watchedIds = useMemo(
    () => new Set((watchlist.data ?? []).map((p) => p.id)),
    [watchlist.data],
  );

  const inStock = useMemo(() => q.data?.stock.filter((s) => s.quantity > 0) ?? [], [q.data]);
  const outOfStock = useMemo(() => q.data?.stock.filter((s) => s.quantity === 0) ?? [], [q.data]);
  const selectedItem = inStock.find((s) => s.productId === selected);
  const maxQty = Math.min(3, selectedItem?.quantity ?? 1);
  const openStatus = isOpenNow(q.data?.ubs.openingHours ?? null);

  const reserve = useMutation({
    mutationFn: () =>
      portalApi.createReservation({ ubsId: id!, productId: selected!, quantity }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["my-reservations"] });
      router.replace({ pathname: "/reservations/[id]", params: { id: r.id } });
    },
    onError: (e: Error) => Alert.alert("Falha", e?.message ?? "Erro ao reservar"),
  });

  const toggleWatch = useMutation({
    mutationFn: ({ pid, action }: { pid: string; action: "add" | "remove" }) =>
      action === "add" ? portalApi.addWatchlist(pid) : portalApi.removeWatchlist(pid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["watchlist"] }),
    onError: (e: Error) => Alert.alert("Erro", e?.message ?? "Falha ao atualizar aviso"),
  });

  function changeQty(delta: number) {
    setQuantity((cur) => Math.max(1, Math.min(maxQty, cur + delta)));
  }

  function selectProduct(pid: string) {
    setSelected(pid);
    setQuantity(1);
  }

  async function openRoute() {
    if (!q.data?.ubs) return;
    const { latitude, longitude, name } = q.data.ubs;
    const label = encodeURIComponent(name);
    const url =
      Platform.OS === "ios"
        ? `maps://?q=${label}&ll=${latitude},${longitude}`
        : `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`;
    const fallback = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
    const ok = await Linking.canOpenURL(url);
    Linking.openURL(ok ? url : fallback).catch(() => Linking.openURL(fallback));
  }

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 180, gap: spacing.md }}>
        {q.isLoading && (
          <View style={styles.loader}>
            <ActivityIndicator color={colors.brand} />
          </View>
        )}

        {q.data?.ubs && (
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <View style={styles.iconBubbleLg}>
                <Icon name="pin" size={22} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  <Text style={styles.title} numberOfLines={2}>{q.data.ubs.name}</Text>
                  <Pressable
                    onPress={toggleFavorite}
                    style={({ pressed }) => [
                      styles.favBtn,
                      isFav && styles.favBtnActive,
                      pressed && { opacity: 0.7 },
                    ]}
                  >
                    <Icon name="star" size={16} color={isFav ? "#fff" : colors.brand} />
                  </Pressable>
                </View>
                <Text style={styles.sub}>{q.data.ubs.address}</Text>
                <Text style={styles.sub}>{q.data.ubs.city}/{q.data.ubs.state}</Text>
                {q.data.ubs.openingHours && (
                  <View style={styles.hours}>
                    <Icon name="clock" size={14} color={colors.textMuted} />
                    <Text style={styles.hoursText}>{q.data.ubs.openingHours}</Text>
                    {openStatus !== null && (
                      <Badge tone={openStatus ? "success" : "danger"} label={openStatus ? "Aberta" : "Fechada"} />
                    )}
                  </View>
                )}
                {q.data.ubs.phone && (
                  <Pressable
                    onPress={() => Linking.openURL(`tel:${q.data!.ubs.phone?.replace(/\D/g, "")}`)}
                    style={styles.hours}
                  >
                    <Icon name="phone" size={14} color={colors.brand} />
                    <Text style={[styles.hoursText, { color: colors.brand, textDecorationLine: "underline" }]}>
                      {q.data.ubs.phone}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
            <Pressable
              onPress={openRoute}
              style={({ pressed }) => [styles.routeBtn, pressed && { opacity: 0.85 }]}
            >
              <Icon name="map" size={16} color="#fff" />
              <Text style={styles.routeBtnText}>Rota até a UBS</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.section}>Estoque disponível</Text>
          <Badge tone="brand" label={`${inStock.length} ${inStock.length === 1 ? "item" : "itens"}`} />
        </View>

        {inStock.length === 0 && !q.isLoading ? (
          <EmptyState
            icon={<Icon name="pill" size={22} color={colors.brand} />}
            title="Sem itens disponíveis"
            subtitle="Volte depois para novas remessas."
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {inStock.map((item) => {
              const active = item.productId === selected;
              return (
                <Pressable
                  key={item.productId}
                  onPress={() => selectProduct(item.productId)}
                  style={({ pressed }) => [
                    styles.stockItem,
                    active && styles.stockItemActive,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <View style={styles.iconBubble}>
                    <Icon name="pill" size={18} color={colors.brand} />
                  </View>
                  <Text style={styles.stockName} numberOfLines={2}>{item.productName}</Text>
                  <View style={styles.qtyChip}>
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {outOfStock.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.section}>Sem estoque</Text>
              <Badge tone="neutral" label={`${outOfStock.length}`} />
            </View>
            <Text style={styles.outHint}>Toque no sino para ser avisado quando chegar.</Text>
            <View style={{ gap: spacing.sm }}>
              {outOfStock.map((item) => {
                const watched = watchedIds.has(item.productId);
                return (
                  <View key={item.productId} style={styles.stockItemMuted}>
                    <View style={styles.iconBubbleMuted}>
                      <Icon name="pill" size={18} color={colors.textMuted} />
                    </View>
                    <Text style={styles.stockNameMuted} numberOfLines={2}>{item.productName}</Text>
                    <Pressable
                      onPress={() =>
                        toggleWatch.mutate({ pid: item.productId, action: watched ? "remove" : "add" })
                      }
                      disabled={toggleWatch.isPending}
                      style={({ pressed }) => [
                        styles.bellBtn,
                        watched && styles.bellBtnActive,
                        pressed && { opacity: 0.7 },
                      ]}
                    >
                      <Icon name={watched ? "bell" : "bell-off"} size={16} color={watched ? "#fff" : colors.brand} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {selectedItem && (
        <View style={styles.footer}>
          <View style={styles.qtyRow}>
            <Text style={styles.qtyLabel}>Quantidade</Text>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => changeQty(-1)}
                disabled={quantity <= 1}
                style={({ pressed }) => [styles.stepBtn, quantity <= 1 && { opacity: 0.4 }, pressed && { opacity: 0.6 }]}
              >
                <Text style={styles.stepText}>−</Text>
              </Pressable>
              <Text style={styles.qtyValue}>{quantity}</Text>
              <Pressable
                onPress={() => changeQty(1)}
                disabled={quantity >= maxQty}
                style={({ pressed }) => [styles.stepBtn, quantity >= maxQty && { opacity: 0.4 }, pressed && { opacity: 0.6 }]}
              >
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
            <Text style={styles.qtyMax}>máx {maxQty}</Text>
          </View>
          <Button
            title={reserve.isPending ? "Reservando…" : `Reservar ${quantity}x`}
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
  loader: { paddingVertical: spacing.xl, alignItems: "center" },
  header: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: spacing.md,
    ...shadow.card,
  },
  headerRow: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  iconBubbleLg: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center",
  },
  iconBubble: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center",
  },
  iconBubbleMuted: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center",
  },
  title: { ...typography.h1, color: colors.text, flex: 1 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  favBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center",
  },
  favBtnActive: { backgroundColor: colors.brand },
  sub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  hours: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6, flexWrap: "wrap" },
  hoursText: { ...typography.small, color: colors.textMuted },
  routeBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: colors.brand, paddingVertical: 12, borderRadius: radius.md,
  },
  routeBtnText: { color: "#fff", ...typography.bodyBold },

  sectionHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    marginTop: spacing.sm,
  },
  section: { ...typography.h2, color: colors.text },
  outHint: { ...typography.small, color: colors.textMuted, marginBottom: 4 },

  stockItem: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border,
  },
  stockItemActive: {
    borderColor: colors.brand, borderWidth: 2, backgroundColor: colors.brandSoft,
  },
  stockItemMuted: {
    flexDirection: "row", alignItems: "center", gap: spacing.md,
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border,
    opacity: 0.85,
  },
  stockName: { ...typography.bodyBold, color: colors.text, flex: 1 },
  stockNameMuted: { ...typography.bodyBold, color: colors.textMuted, flex: 1 },
  qtyChip: {
    backgroundColor: colors.brand, paddingHorizontal: 12, paddingVertical: 4,
    borderRadius: radius.pill, minWidth: 40, alignItems: "center",
  },
  qtyText: { color: "#fff", ...typography.small, fontWeight: "700" },
  bellBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center",
  },
  bellBtnActive: { backgroundColor: colors.brand },

  footer: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    padding: spacing.lg, backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, gap: spacing.sm,
  },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  qtyLabel: { ...typography.small, color: colors.textMuted, flex: 1 },
  stepper: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: colors.surface, borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border,
    paddingHorizontal: 4, paddingVertical: 2,
  },
  stepBtn: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
    backgroundColor: colors.brandSoft,
  },
  stepText: { ...typography.h2, color: colors.brand, lineHeight: 22 },
  qtyValue: { ...typography.bodyBold, color: colors.text, minWidth: 24, textAlign: "center" },
  qtyMax: { ...typography.tiny, color: colors.textSubtle },
});
