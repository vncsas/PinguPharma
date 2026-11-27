import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Dimensions, FlatList, Linking, Modal, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Brightness from "expo-brightness";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import QRCode from "react-native-qrcode-svg";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, Icon } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import type { Reservation, ReservationStatus } from "@/features/portal/types";
import { env } from "@/lib/env";

const SLIDE_WIDTH = Dimensions.get("window").width - spacing.lg * 2;

const statusMap: Record<
  ReservationStatus,
  { label: string; tone: "warn" | "success" | "neutral" | "danger" }
> = {
  PENDING: { label: "Pendente", tone: "warn" },
  FULFILLED: { label: "Retirada", tone: "success" },
  EXPIRED: { label: "Expirada", tone: "neutral" },
  CANCELED: { label: "Cancelada", tone: "danger" },
};

type TimelineStep = {
  key: string;
  label: string;
  at: string | null;
  done: boolean;
  active: boolean;
  tone: "brand" | "success" | "neutral" | "danger";
};

function buildTimeline(r: Reservation): TimelineStep[] {
  const steps: TimelineStep[] = [
    {
      key: "created",
      label: "Reserva criada",
      at: r.createdAt,
      done: true,
      active: false,
      tone: "brand",
    },
  ];

  if (r.status === "PENDING") {
    steps.push({
      key: "pending",
      label: "Aguardando retirada",
      at: null,
      done: false,
      active: true,
      tone: "brand",
    });
    steps.push({
      key: "expires",
      label: `Expira em ${new Date(r.expiresAt).toLocaleString("pt-BR")}`,
      at: null,
      done: false,
      active: false,
      tone: "neutral",
    });
  } else if (r.status === "FULFILLED") {
    steps.push({
      key: "fulfilled",
      label: "Retirada confirmada",
      at: r.fulfilledAt,
      done: true,
      active: true,
      tone: "success",
    });
  } else if (r.status === "CANCELED") {
    steps.push({
      key: "canceled",
      label: "Cancelada",
      at: r.canceledAt,
      done: true,
      active: true,
      tone: "danger",
    });
  } else if (r.status === "EXPIRED") {
    steps.push({
      key: "expired",
      label: "Expirou sem retirada",
      at: r.expiresAt,
      done: true,
      active: true,
      tone: "neutral",
    });
  }

  return steps;
}

function fmtWhen(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR");
}

function useCountdown(targetIso: string | null): { hours: number; minutes: number; seconds: number; expired: boolean } {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  if (!targetIso) return { hours: 0, minutes: 0, seconds: 0, expired: true };
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0, expired: true };
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  // force re-render via tick
  void tick;
  return { hours: h, minutes: m, seconds: s, expired: false };
}

function ExpiryBadge({ targetIso }: { targetIso: string }) {
  const c = useCountdown(targetIso);
  if (c.expired) return null;
  return (
    <View style={styles.countdownBox}>
      <Text style={styles.countdownLabel}>Expira em</Text>
      <Text style={styles.countdownValue}>
        {String(c.hours).padStart(2, "0")}:
        {String(c.minutes).padStart(2, "0")}:
        {String(c.seconds).padStart(2, "0")}
      </Text>
    </View>
  );
}

export default function ReservationDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const [qrFullscreen, setQrFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  const q = useQuery({
    queryKey: ["reservation", id],
    queryFn: () => portalApi.getReservation(id!),
    enabled: !!id,
    refetchInterval: (query) => {
      const data = query.state.data as Reservation | undefined;
      return data?.status === "PENDING" ? 30_000 : false;
    },
  });

  const pendingQ = useQuery({
    queryKey: ["my-reservations", "PENDING"],
    queryFn: () => portalApi.listReservations("PENDING"),
    staleTime: 15_000,
  });

  const cancel = useMutation({
    mutationFn: () => portalApi.cancelReservation(id!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reservation", id] });
      qc.invalidateQueries({ queryKey: ["my-reservations"] });
    },
  });

  function onCancel() {
    Alert.alert("Cancelar reserva", "Tem certeza?", [
      { text: "Não", style: "cancel" },
      {
        text: "Sim",
        style: "destructive",
        onPress: () =>
          cancel.mutate(undefined, {
            onError: (e: Error) => Alert.alert("Erro", e?.message),
          }),
      },
    ]);
  }

  function openReceipt() {
    const url = `${env.apiBaseUrl}/portal/reservations/${id}/receipt.pdf`;
    Linking.openURL(url).catch(() =>
      Alert.alert("Falha", "Não foi possível abrir o recibo"),
    );
  }

  async function copyCode(code: string) {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function shareCode(code: string, productName: string, ubsName: string) {
    try {
      await Share.share({
        message: `Minha reserva ${productName} na ${ubsName}. Código: ${code}`,
      });
    } catch {
      // user canceled
    }
  }

  const current = q.data;
  const pendingList = pendingQ.data ?? [];

  const slides = useMemo<Reservation[]>(() => {
    if (!current) return [];
    if (current.status !== "PENDING") return [current];
    const others = pendingList.filter((x) => x.id !== current.id);
    return [current, ...others];
  }, [current, pendingList]);

  const [activeIndex, setActiveIndex] = useState(0);
  const flatRef = useRef<FlatList<Reservation> | null>(null);
  const r = slides[activeIndex] ?? current;
  const canCancel = r?.status === "PENDING";
  const countdown = useCountdown(canCancel && r ? r.expiresAt : null);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (!current) return;
    const justCreated = Date.now() - new Date(current.createdAt).getTime() < 10_000;
    if (justCreated) setShowBanner(true);
  }, [current?.id]);

  useEffect(() => {
    if (!showBanner) return;
    const t = setTimeout(() => setShowBanner(false), 4000);
    return () => clearTimeout(t);
  }, [showBanner]);

  if (q.isLoading) {
    return (
      <Screen>
        <View style={styles.loader}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </Screen>
    );
  }

  if (!r) {
    return (
      <Screen title="Reserva">
        <Text style={styles.notFound}>Reserva não encontrada.</Text>
      </Screen>
    );
  }

  const s = statusMap[r.status];
  const timeline = buildTimeline(r);

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg }}
        refreshControl={
          <RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />
        }
      >
        {showBanner && (
          <View style={styles.successBanner}>
            <View style={styles.successIcon}>
              <Icon name="check" size={24} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.successTitle}>Reserva confirmada!</Text>
              <Text style={styles.successSub}>Apresente o QR code na UBS para retirar.</Text>
            </View>
          </View>
        )}

        {slides.length > 1 && (
          <View style={styles.carouselHeader}>
            <Text style={styles.carouselTitle}>
              {activeIndex + 1} de {slides.length} reservas pendentes
            </Text>
            <Text style={styles.carouselHint}>Deslize para ver as outras ←→</Text>
          </View>
        )}

        <FlatList
          ref={flatRef}
          data={slides}
          keyExtractor={(x) => x.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={0}
          getItemLayout={(_, i) => ({ length: SLIDE_WIDTH, offset: SLIDE_WIDTH * i, index: i })}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / SLIDE_WIDTH);
            if (idx !== activeIndex) setActiveIndex(idx);
          }}
          renderItem={({ item }) => {
            const itemStatus = statusMap[item.status];
            const itemCountdown = item.status === "PENDING"
              ? { expiresAt: item.expiresAt }
              : null;
            return (
              <View style={{ width: SLIDE_WIDTH }}>
                <Card style={styles.qrCard}>
                  <Badge tone={itemStatus.tone} label={itemStatus.label} />
                  <Text style={styles.productTitle} numberOfLines={2}>
                    {item.product?.name ?? "Medicamento"}
                  </Text>
                  <Text style={styles.productSub} numberOfLines={1}>
                    {item.quantity}x · {item.ubs?.name ?? "UBS"}
                  </Text>
                  {itemCountdown && (
                    <ExpiryBadge targetIso={item.expiresAt} />
                  )}
                  <Pressable onPress={() => setQrFullscreen(true)} style={styles.qrFrame}>
                    <QRCode value={item.code} size={180} backgroundColor="#fff" color={colors.text} />
                  </Pressable>
                  <Pressable onPress={() => copyCode(item.code)} style={styles.codePressable}>
                    <Text style={styles.code}>{item.code}</Text>
                    <Text style={styles.hint}>{copied ? "Copiado!" : "Toque para copiar"}</Text>
                  </Pressable>
                  <View style={styles.qrActions}>
                    <Button
                      title="Ampliar QR"
                      variant="secondary"
                      onPress={() => setQrFullscreen(true)}
                      leading={<Icon name="qr" />}
                    />
                    <Button
                      title="Compartilhar"
                      variant="secondary"
                      onPress={() =>
                        shareCode(item.code, item.product?.name ?? "medicamento", item.ubs?.name ?? "UBS")
                      }
                      leading={<Icon name="arrow-right" />}
                    />
                  </View>
                </Card>
              </View>
            );
          }}
        />

        {slides.length > 1 && (
          <View style={styles.dots}>
            {slides.map((_, i) => (
              <View
                key={i}
                style={[styles.dot, i === activeIndex && styles.dotActive]}
              />
            ))}
          </View>
        )}

        <QrModal
          visible={qrFullscreen}
          code={r.code}
          onClose={() => setQrFullscreen(false)}
        />


        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Linha do tempo</Text>
        </View>
        <Card style={styles.timelineCard}>
          {timeline.map((step, i) => (
            <View key={step.key} style={styles.timelineRow}>
              <View style={styles.timelineRail}>
                <View
                  style={[
                    styles.timelineDot,
                    step.done && { backgroundColor: toneColor(step.tone) },
                    step.active && !step.done && styles.timelineDotActive,
                  ]}
                />
                {i < timeline.length - 1 && (
                  <View
                    style={[
                      styles.timelineLine,
                      step.done && { backgroundColor: toneColor(step.tone) },
                    ]}
                  />
                )}
              </View>
              <View style={styles.timelineBody}>
                <Text
                  style={[
                    styles.timelineLabel,
                    (step.done || step.active) && { color: colors.text },
                  ]}
                >
                  {step.label}
                </Text>
                {step.at && <Text style={styles.timelineWhen}>{fmtWhen(step.at)}</Text>}
              </View>
            </View>
          ))}
        </Card>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Detalhes</Text>
        </View>
        <Card style={styles.infoCard}>
          <Row icon="pill" label="Produto" value={r.product?.name ?? "—"} />
          <Divider />
          <Row icon="plus" label="Quantidade" value={String(r.quantity)} />
          <Divider />
          <Row icon="pin" label="UBS" value={r.ubs?.name ?? "—"} />
          <Divider />
          <Row icon="pin" label="Endereço" value={r.ubs?.address ?? "—"} />
          {r.ubs?.city && (
            <>
              <Divider />
              <Row icon="pin" label="Cidade" value={r.ubs.city} />
            </>
          )}
        </Card>

        <View style={styles.actions}>
          {canCancel && (
            <Button
              title="Ver fila virtual"
              variant="brand"
              onPress={() => router.push({ pathname: "/queue/[id]", params: { id: r.id } })}
              fullWidth
              leading={<Icon name="clipboard" color="#fff" />}
            />
          )}
          {canCancel && (
            <Button
              title="Ativar lembrete 2h antes"
              variant="secondary"
              onPress={async () => {
                const mod = await import("@/lib/push");
                const sid = await mod.scheduleReservationReminder(
                  r.id,
                  r.code,
                  r.product?.name ?? "medicamento",
                  r.expiresAt,
                );
                Alert.alert(
                  sid ? "Lembrete criado" : "Não foi possível",
                  sid
                    ? "Você receberá uma notificação 2h antes da expiração."
                    : "Verifique se a reserva ainda expira em mais de 2h e se as notificações estão permitidas.",
                );
              }}
              fullWidth
              leading={<Icon name="bell" />}
            />
          )}
          <Button
            title="Baixar recibo (PDF)"
            variant="secondary"
            onPress={openReceipt}
            fullWidth
            leading={<Icon name="clipboard" />}
          />
          {canCancel && (
            <Button
              title={cancel.isPending ? "Cancelando…" : "Cancelar reserva"}
              variant="danger"
              onPress={onCancel}
              loading={cancel.isPending}
              fullWidth
              leading={!cancel.isPending ? <Icon name="x" color="#fff" /> : undefined}
            />
          )}
        </View>

        {r.status === "PENDING" && (
          <Text style={styles.autoRefresh}>Atualizando automaticamente a cada 30s…</Text>
        )}
      </ScrollView>
    </Screen>
  );
}

function QrModal({ visible, code, onClose }: { visible: boolean; code: string; onClose: () => void }) {
  const [prevBrightness, setPrevBrightness] = useState<number | null>(null);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    (async () => {
      try {
        const perm = await Brightness.getPermissionsAsync();
        if (perm.status !== "granted") {
          await Brightness.requestPermissionsAsync();
        }
        const current = await Brightness.getBrightnessAsync();
        if (!cancelled) setPrevBrightness(current);
        await Brightness.setBrightnessAsync(1);
      } catch {
        // best-effort
      }
    })();
    return () => {
      cancelled = true;
      if (prevBrightness !== null) {
        Brightness.setBrightnessAsync(prevBrightness).catch(() => null);
      }
    };
  }, [visible]);

  return (
    <Modal visible={visible} transparent={false} animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <View style={styles.modalQrWrap}>
          <QRCode value={code} size={300} backgroundColor="#fff" color="#000" />
        </View>
        <Text style={styles.modalCode}>{code}</Text>
        <Text style={styles.modalHint}>Apresente ao atendente na UBS</Text>
        <View style={{ marginTop: spacing.xl }}>
          <Button title="Fechar" onPress={onClose} variant="brand" leading={<Icon name="x" color="#fff" />} />
        </View>
      </View>
    </Modal>
  );
}

function toneColor(tone: "brand" | "success" | "neutral" | "danger"): string {
  switch (tone) {
    case "brand":
      return colors.brand;
    case "success":
      return colors.success;
    case "danger":
      return colors.danger;
    default:
      return colors.border;
  }
}

function Row({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Icon name={icon} size={16} color={colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFound: { ...typography.body, color: colors.textMuted, textAlign: "center", marginTop: spacing.xl },

  qrCard: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xl, marginHorizontal: 2 },
  carouselHeader: { alignItems: "center", marginBottom: spacing.sm, gap: 2 },
  carouselTitle: { ...typography.bodyBold, color: colors.text },
  carouselHint: { ...typography.tiny, color: colors.textMuted },
  productTitle: { ...typography.h2, color: colors.text, textAlign: "center", paddingHorizontal: spacing.md },
  productSub: { ...typography.small, color: colors.textMuted, textAlign: "center" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: spacing.sm },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.brand, width: 18 },
  qrFrame: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
  },
  code: { ...typography.h1, color: colors.text, letterSpacing: 3 },
  hint: { ...typography.small, color: colors.textMuted },
  codePressable: { alignItems: "center", gap: 2 },
  countdownBox: {
    alignItems: "center",
    backgroundColor: colors.warningSoft,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.lg,
    gap: 2,
  },
  countdownLabel: { ...typography.tiny, color: colors.textMuted, textTransform: "uppercase" },
  countdownValue: { fontSize: 22, fontWeight: "800", color: colors.text, letterSpacing: 2 },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.success,
    padding: spacing.md,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
  },
  successIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },
  successSub: { color: "rgba(255,255,255,0.9)", ...typography.small, marginTop: 2 },
  qrActions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  modalRoot: {
    flex: 1,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  modalQrWrap: {
    padding: spacing.lg,
    backgroundColor: "#fff",
    borderRadius: radius.lg,
  },
  modalCode: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: 6,
    marginTop: spacing.xl,
  },
  modalHint: { color: "rgba(255,255,255,0.7)", marginTop: 8 },

  sectionHead: { marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.text },

  timelineCard: { padding: spacing.lg, gap: 0 },
  timelineRow: { flexDirection: "row", gap: spacing.md, minHeight: 50 },
  timelineRail: { alignItems: "center", width: 20 },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.border,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  timelineDotActive: {
    borderColor: colors.brand,
    backgroundColor: colors.brandSoft,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  timelineBody: { flex: 1, paddingBottom: spacing.md },
  timelineLabel: { ...typography.body, color: colors.textMuted },
  timelineWhen: { ...typography.tiny, color: colors.textSubtle, marginTop: 2 },

  infoCard: { padding: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  rowIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { ...typography.tiny, color: colors.textMuted, textTransform: "uppercase" },
  rowValue: { ...typography.body, color: colors.text, marginTop: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: spacing.lg },

  actions: { marginTop: spacing.md, gap: spacing.sm },
  autoRefresh: {
    textAlign: "center",
    ...typography.tiny,
    color: colors.textSubtle,
    marginTop: spacing.md,
  },
});
