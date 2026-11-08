import { ActivityIndicator, Alert, Linking, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import QRCode from "react-native-qrcode-svg";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, Icon } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import type { ReservationStatus } from "@/features/portal/types";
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

export default function ReservationDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["reservation", id],
    queryFn: () => portalApi.getReservation(id!),
    enabled: !!id,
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
            onError: (e: any) => Alert.alert("Erro", e?.message),
          }),
      },
    ]);
  }

  function openReceipt() {
    const url = `${env.apiBaseUrl}/portal/reservations/${id}/receipt.pdf`;
    Linking.openURL(url).catch(() =>
      Alert.alert("Falha", "Não foi possível abrir o recibo")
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

  return (
    <Screen scroll>
      <Card style={styles.qrCard}>
        <Badge tone={s.tone} label={s.label} />
        <View style={styles.qrFrame}>
          <QRCode value={r.code} size={180} backgroundColor="#fff" color={colors.text} />
        </View>
        <Text style={styles.code}>{r.code}</Text>
        <Text style={styles.hint}>Apresente este código na UBS</Text>
      </Card>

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
        <Divider />
        <Row icon="calendar" label="Criada em" value={new Date(r.createdAt).toLocaleString("pt-BR")} />
        <Divider />
        <Row icon="clock" label="Expira em" value={new Date(r.expiresAt).toLocaleString("pt-BR")} />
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
    </Screen>
  );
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

  infoCard: { marginTop: spacing.md, padding: 0 },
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
});
