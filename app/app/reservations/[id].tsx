import { ActivityIndicator, Alert, Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import QRCode from "react-native-qrcode-svg";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, Icon } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import type { Reservation, ReservationStatus } from "@/features/portal/types";
import { env } from "@/lib/env";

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

export default function ReservationDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["reservation", id],
    queryFn: () => portalApi.getReservation(id!),
    enabled: !!id,
    refetchInterval: (query) => {
      const data = query.state.data as Reservation | undefined;
      return data?.status === "PENDING" ? 30_000 : false;
    },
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

  if (q.isLoading) {
    return (
      <Screen>
        <View style={styles.loader}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </Screen>
    );
  }

  if (!q.data) {
    return (
      <Screen title="Reserva">
        <Text style={styles.notFound}>Reserva não encontrada.</Text>
      </Screen>
    );
  }

  const r = q.data;
  const s = statusMap[r.status];
  const canCancel = r.status === "PENDING";
  const timeline = buildTimeline(r);

  return (
    <Screen padded={false}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg }}
        refreshControl={
          <RefreshControl refreshing={q.isRefetching} onRefresh={() => q.refetch()} tintColor={colors.brand} />
        }
      >
        <Card style={styles.qrCard}>
          <Badge tone={s.tone} label={s.label} />
          <View style={styles.qrFrame}>
            <QRCode value={r.code} size={180} backgroundColor="#fff" color={colors.text} />
          </View>
          <Text style={styles.code}>{r.code}</Text>
          <Text style={styles.hint}>Apresente este código na UBS</Text>
        </Card>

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

  qrCard: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xl },
  qrFrame: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
  },
  code: { ...typography.h1, color: colors.text, letterSpacing: 3 },
  hint: { ...typography.small, color: colors.textMuted },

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
