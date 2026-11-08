import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import Constants from "expo-constants";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, Icon } from "@/components/ui";
import type { IconName } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import { auth } from "@/lib/auth";

function formatCpf(cpf: string) {
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11) return cpf;
  return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function formatPhone(p: string) {
  const d = p.replace(/\D/g, "");
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return p;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "").toUpperCase() + (parts[1]?.[0] ?? "").toUpperCase();
}

const isExpoGo = Constants.appOwnership === "expo";
const appVersion = Constants.expoConfig?.version ?? "0.1.0";

export default function Profile() {
  const me = useQuery({ queryKey: ["me"], queryFn: () => portalApi.me() });
  const myReservations = useQuery({
    queryKey: ["my-reservations"],
    queryFn: () => portalApi.listReservations(),
    retry: 0,
  });
  const watchlist = useQuery({ queryKey: ["watchlist"], queryFn: () => portalApi.listWatchlist(), retry: 0 });

  const reservations = myReservations.data ?? [];
  const stats = {
    pending: reservations.filter((r) => r.status === "PENDING").length,
    fulfilled: reservations.filter((r) => r.status === "FULFILLED").length,
    total: reservations.length,
    watch: (watchlist.data ?? []).length,
  };

  async function logout() {
    Alert.alert("Sair da conta", "Deseja encerrar sua sessão?", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sair",
        style: "destructive",
        onPress: async () => {
          try {
            const mod = await import("@/lib/push");
            await mod.unsubscribePushToken();
          } catch {
            // best-effort
          }
          await auth.clear();
          router.replace("/(auth)/login");
        },
      },
    ]);
  }

  async function togglePush() {
    if (isExpoGo) {
      Alert.alert(
        "Indisponível em Expo Go",
        "Notificações push precisam de um build de desenvolvimento (SDK 53+)."
      );
      return;
    }
    try {
      const mod = await import("@/lib/push");
      const token = await mod.registerPushToken();
      Alert.alert(token ? "Notificações ativadas" : "Permissão negada", token ?? "");
    } catch (e: any) {
      Alert.alert("Erro", e?.message ?? "Falha ao ativar push");
    }
  }

  return (
    <Screen scroll>
      <Text style={styles.eyebrow}>Perfil</Text>
      <Text style={styles.title}>Sua conta</Text>
      <Text style={styles.subtitle}>Dados cadastrais, atividade e preferências.</Text>

      {me.isLoading && (
        <View style={styles.loader}>
          <ActivityIndicator color={colors.brand} />
        </View>
      )}

      {me.data && (
        <>
          <Card style={styles.identityCard}>
            <View style={styles.identityRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials(me.data.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.identityName}>{me.data.name}</Text>
                {me.data.email && <Text style={styles.identityEmail}>{me.data.email}</Text>}
                <View style={styles.identityBadges}>
                  <Badge tone="brand" label="Cidadão" />
                  <Badge tone="success" label="Ativo" />
                </View>
              </View>
            </View>
          </Card>

          <SectionHeader title="Atividade" subtitle="Resumo das suas reservas e avisos" />
          <View style={styles.statsGrid}>
            <StatCell label="Reservas ativas" value={stats.pending} />
            <StatCell label="Já retiradas" value={stats.fulfilled} />
            <StatCell label="Total" value={stats.total} />
            <StatCell label="Avisos" value={stats.watch} />
          </View>

          <SectionHeader title="Dados cadastrais" subtitle="Como estão registrados no sistema" />
          <Card padded={false}>
            <InfoRow label="Nome completo" value={me.data.name} />
            <Divider />
            <InfoRow label="CPF" value={formatCpf(me.data.cpf)} mono />
            <Divider />
            <InfoRow label="E-mail" value={me.data.email ?? "Não cadastrado"} muted={!me.data.email} />
            <Divider />
            <InfoRow
              label="Telefone"
              value={me.data.phone ? formatPhone(me.data.phone) : "Não cadastrado"}
              muted={!me.data.phone}
            />
          </Card>

          <SectionHeader title="Saúde" subtitle="Seu tratamento e lembretes" />
          <Card padded={false}>
            <MenuRow
              icon="pill"
              label="Meus remédios"
              sub="Lista + alarmes nos horários"
              onPress={() => router.push("/meds")}
            />
            <Divider />
            <MenuRow
              icon="bell"
              label="Avisos de reposição"
              sub={`${stats.watch} medicamento${stats.watch === 1 ? "" : "s"} monitorado${stats.watch === 1 ? "" : "s"}`}
              onPress={() => router.push("/watchlist")}
            />
            <Divider />
            <MenuRow
              icon="pill"
              label="Catálogo de medicamentos"
              sub="Buscar e explorar"
              onPress={() => router.push("/catalog")}
            />
          </Card>

          <SectionHeader title="Reservas" subtitle="Histórico e atalhos" />
          <Card padded={false}>
            <MenuRow
              icon="clipboard"
              label="Histórico de reservas"
              sub="Retiradas, canceladas e expiradas"
              onPress={() => router.push("/history")}
            />
          </Card>

          <SectionHeader title="Preferências" subtitle="Notificações" />
          <Card padded={false}>
            <MenuRow
              icon="bell-off"
              label="Notificações push"
              sub={isExpoGo ? "Indisponível no Expo Go" : "Ativar/testar push"}
              onPress={togglePush}
              disabled={isExpoGo}
            />
          </Card>

          <SectionHeader title="Sobre" subtitle="Informações do aplicativo" />
          <Card padded={false}>
            <InfoRow label="Versão" value={appVersion} mono />
            <Divider />
            <InfoRow label="Ambiente" value={isExpoGo ? "Expo Go" : "Build nativo"} />
          </Card>

          <View style={{ marginTop: spacing.xl }}>
            <Button
              title="Sair da conta"
              variant="danger"
              onPress={logout}
              fullWidth
              leading={<Icon name="logout" color="#fff" />}
            />
          </View>

          <Text style={styles.footer}>PinguPharma · Portal do cidadão</Text>
        </>
      )}
    </Screen>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle && <Text style={styles.sectionSub}>{subtitle}</Text>}
    </View>
  );
}

function StatCell({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statCell}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function InfoRow({ label, value, mono, muted }: { label: string; value: string; mono?: boolean; muted?: boolean }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, mono && styles.mono, muted && { color: colors.textSubtle }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function MenuRow({
  icon,
  label,
  sub,
  onPress,
  disabled,
}: {
  icon: IconName;
  label: string;
  sub?: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.menuRow,
        pressed && !disabled && { backgroundColor: colors.surfaceAlt },
        disabled && { opacity: 0.5 },
      ]}
    >
      <View style={styles.linkIcon}>
        <Icon name={icon} size={16} color={colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.menuLabel}>{label}</Text>
        {sub && <Text style={styles.menuSub}>{sub}</Text>}
      </View>
      <Icon name="chevron-right" size={16} color={colors.textSubtle} />
    </Pressable>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  eyebrow: {
    ...typography.tiny,
    color: colors.brand,
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  title: { ...typography.display, color: colors.text, marginTop: 6 },
  subtitle: { ...typography.body, color: colors.textMuted, marginTop: 4 },

  loader: { paddingVertical: spacing.xl, alignItems: "center" },

  identityCard: { marginTop: spacing.lg, padding: spacing.lg },
  identityRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.text,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 20, fontWeight: "700" },
  identityName: { fontSize: 17, fontWeight: "700", color: colors.text },
  identityEmail: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  identityBadges: { flexDirection: "row", gap: 6, marginTop: 8 },

  sectionHeader: { marginTop: spacing.xl, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: colors.text },
  sectionSub: { ...typography.small, color: colors.textMuted, marginTop: 1 },

  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  statCell: {
    width: "48%",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  statLabel: { ...typography.small, color: colors.textMuted },
  statValue: { fontSize: 22, fontWeight: "700", color: colors.text, marginTop: 4 },

  infoRow: {
    paddingVertical: 12,
    paddingHorizontal: spacing.lg,
    gap: 4,
  },
  infoLabel: { ...typography.tiny, color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.6 },
  infoValue: { ...typography.body, color: colors.text, fontWeight: "500" },
  mono: { fontFamily: "monospace" },

  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
  },
  linkIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: { fontSize: 15, fontWeight: "600", color: colors.text },
  menuSub: { ...typography.small, color: colors.textMuted, marginTop: 2 },

  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: spacing.lg },

  footer: {
    textAlign: "center",
    ...typography.tiny,
    color: colors.textSubtle,
    marginTop: spacing.lg,
  },
});
