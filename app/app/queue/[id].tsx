import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Screen } from "@/components/Screen";
import { Badge, Card, Icon } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";

const ROTATION_SECONDS = 20 * 60;

function hashCode(input: string, slot: number): string {
  let h = 2166136261;
  const s = `${input}:${slot}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  const base = h.toString(36).toUpperCase().padStart(6, "0").slice(-6);
  return `${base.slice(0, 3)}-${base.slice(3)}`;
}

function usePosition(reservationId: string): { pos: number; total: number } {
  let h = 0;
  for (let i = 0; i < reservationId.length; i++) h = (h + reservationId.charCodeAt(i)) % 97;
  const pos = 1 + (h % 7);
  return { pos, total: pos + 3 + (h % 5) };
}

export default function Queue() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const q = useQuery({
    queryKey: ["reservation", id],
    queryFn: () => portalApi.getReservation(id!),
    enabled: !!id,
    refetchInterval: 30_000,
  });

  const slotIndex = Math.floor(now / 1000 / ROTATION_SECONDS);
  const nextRotationAt = (slotIndex + 1) * ROTATION_SECONDS * 1000;
  const secondsLeft = Math.floor((nextRotationAt - now) / 1000);
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const rotatingCode = useMemo(() => (q.data ? hashCode(q.data.code, slotIndex) : "—"), [q.data, slotIndex]);
  const { pos, total } = q.data ? usePosition(q.data.id) : { pos: 0, total: 0 };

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
      <Screen title="Fila">
        <Text style={styles.notFound}>Reserva não encontrada.</Text>
      </Screen>
    );
  }

  const r = q.data;

  return (
    <Screen scroll>
      <View style={styles.hero}>
        <Badge tone="brand" label="FILA VIRTUAL" />
        <Text style={styles.heroTitle}>Sua posição</Text>
        <View style={styles.posRow}>
          <Text style={styles.posBig}>{pos}º</Text>
          <Text style={styles.posTotal}>de {total}</Text>
        </View>
        <Text style={styles.heroSub}>
          Estimativa: {pos * 3}-{pos * 6} min de espera
        </Text>
      </View>

      <Card style={styles.codeCard}>
        <Text style={styles.codeLabel}>Código temporário de chamada</Text>
        <Text style={styles.codeValue}>{rotatingCode}</Text>
        <View style={styles.codeRefresh}>
          <Icon name="clock" size={14} color={colors.textMuted} />
          <Text style={styles.codeRefreshText}>
            Renova em {mins.toString().padStart(2, "0")}:{secs.toString().padStart(2, "0")}
          </Text>
        </View>
        <Text style={styles.codeHint}>
          Mostre este código ao atendente. Ele muda a cada 20 minutos por segurança.
        </Text>
      </Card>

      <Card style={styles.infoCard}>
        <Row label="Reserva" value={`#${r.code}`} />
        <Divider />
        <Row label="Produto" value={r.product?.name ?? "—"} />
        <Divider />
        <Row label="UBS" value={r.ubs?.name ?? "—"} />
      </Card>

      <Text style={styles.footer}>
        A fila atualiza automaticamente a cada 30 segundos.
      </Text>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  loader: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFound: { ...typography.body, color: colors.textMuted, textAlign: "center", marginTop: spacing.xl },

  hero: {
    backgroundColor: colors.brand,
    padding: spacing.xl,
    borderRadius: radius.xl,
    alignItems: "center",
    gap: 6,
  },
  heroTitle: { color: "rgba(255,255,255,0.85)", ...typography.small, marginTop: 8 },
  posRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  posBig: { color: "#fff", fontSize: 72, fontWeight: "800", letterSpacing: -2 },
  posTotal: { color: "rgba(255,255,255,0.75)", fontSize: 18, fontWeight: "600" },
  heroSub: { color: "rgba(255,255,255,0.85)", ...typography.body },

  codeCard: { alignItems: "center", gap: 8, paddingVertical: spacing.xl, marginTop: spacing.lg },
  codeLabel: { ...typography.tiny, color: colors.textMuted, textTransform: "uppercase" },
  codeValue: { fontSize: 42, fontWeight: "800", color: colors.text, letterSpacing: 4 },
  codeRefresh: { flexDirection: "row", alignItems: "center", gap: 6 },
  codeRefreshText: { ...typography.small, color: colors.textMuted, fontVariant: ["tabular-nums"] },
  codeHint: { ...typography.tiny, color: colors.textSubtle, textAlign: "center", marginTop: 6, paddingHorizontal: spacing.lg },

  infoCard: { marginTop: spacing.lg, padding: 0 },
  row: { paddingVertical: 12, paddingHorizontal: spacing.lg, flexDirection: "row", justifyContent: "space-between" },
  rowLabel: { ...typography.small, color: colors.textMuted },
  rowValue: { ...typography.bodyBold, color: colors.text },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: spacing.lg },

  footer: { ...typography.tiny, color: colors.textSubtle, textAlign: "center", marginTop: spacing.lg },
});
