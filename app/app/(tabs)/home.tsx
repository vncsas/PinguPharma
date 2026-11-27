import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Badge, Card, EmptyState, Icon, Input } from "@/components/ui";
import type { IconName } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import { prefs } from "@/lib/auth";

function useDebounced<T>(value: T, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

const SUGGESTIONS = ["Dipirona", "Paracetamol", "Ibuprofeno", "Amoxicilina", "Omeprazol", "Losartana"];

const QUICK_LINKS: { icon: IconName; label: string; sub: string; to: string }[] = [
  { icon: "pin", label: "UBS próximas", sub: "Encontrar unidades por distância", to: "/(tabs)/ubs" },
  { icon: "clipboard", label: "Minhas reservas", sub: "Códigos e status de retirada", to: "/(tabs)/reservations" },
  { icon: "clipboard", label: "Histórico", sub: "Retiradas, canceladas e expiradas", to: "/history" },
];

const HEALTH_LINKS: { icon: IconName; label: string; sub: string; to: string }[] = [
  { icon: "pill", label: "Meus remédios", sub: "Lista + alarmes nos horários", to: "/meds" },
  { icon: "bell", label: "Avisos de reposição", sub: "Notificação quando chegar estoque", to: "/watchlist" },
  { icon: "pill", label: "Catálogo de medicamentos", sub: "Buscar e explorar", to: "/catalog" },
];

export default function Home() {
  const [q, setQ] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const debounced = useDebounced(q);

  useEffect(() => {
    prefs.get().then((p) => setRecentSearches(p.recentSearches ?? []));
  }, []);

  useEffect(() => {
    const term = debounced.trim();
    if (term.length < 2) return;
    const handle = setTimeout(async () => {
      const current = (await prefs.get()).recentSearches ?? [];
      const next = [term, ...current.filter((s) => s.toLowerCase() !== term.toLowerCase())].slice(0, 5);
      await prefs.set({ recentSearches: next });
      setRecentSearches(next);
    }, 1200);
    return () => clearTimeout(handle);
  }, [debounced]);

  const me = useQuery({ queryKey: ["me"], queryFn: () => portalApi.me(), retry: 0 });
  const myReservations = useQuery({
    queryKey: ["my-reservations"],
    queryFn: () => portalApi.listReservations(),
    retry: 0,
  });

  const search = useQuery({
    queryKey: ["medications", debounced],
    queryFn: () => portalApi.searchMedications(debounced),
    enabled: debounced.trim().length >= 2,
  });

  const firstName = me.data?.name?.split(" ")[0] ?? "cidadão";
  const allReservations = myReservations.data ?? [];
  const pending = allReservations.filter((r) => r.status === "PENDING").length;
  const fulfilled = allReservations.filter((r) => r.status === "FULFILLED").length;
  const lastActive = allReservations
    .filter((r) => r.status === "PENDING")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

  const searching = debounced.trim().length >= 2;

  return (
    <Screen scroll>
      <Eyebrow>Portal do cidadão</Eyebrow>
      <Text style={styles.title}>Olá, {firstName}.</Text>
      <Text style={styles.subtitle}>Encontre e reserve medicamentos em UBS da sua região.</Text>

      <View style={styles.searchWrap}>
        <Input
          placeholder="Buscar medicamento ou princípio ativo"
          value={q}
          onChangeText={setQ}
          leading={<Icon name="search" size={16} />}
          autoCorrect={false}
          autoCapitalize="none"
        />
      </View>

      {searching ? (
        <SearchResults loading={search.isLoading} items={search.data ?? []} />
      ) : (
        <>
          {lastActive && (
            <Pressable
              onPress={() =>
                router.push({ pathname: "/reservations/[id]", params: { id: lastActive.id } })
              }
              style={({ pressed }) => [styles.activeCard, pressed && { opacity: 0.9 }]}
            >
              <View style={styles.activeTop}>
                <Badge tone="warn" label="Reserva ativa" />
                <Text style={styles.activeCode}>#{lastActive.code}</Text>
              </View>
              <Text style={styles.activeProduct} numberOfLines={1}>
                {lastActive.product?.name ?? "Produto"}
              </Text>
              <Text style={styles.activeUbs} numberOfLines={1}>
                <Icon name="pin" size={12} color="#fff" /> {lastActive.ubs?.name ?? "UBS"}
              </Text>
              <View style={styles.activeFooter}>
                <Text style={styles.activeExp}>
                  Expira {new Date(lastActive.expiresAt).toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
                <View style={styles.activeCta}>
                  <Text style={styles.activeCtaText}>Ver QR</Text>
                  <Icon name="arrow-right" size={12} color="#fff" />
                </View>
              </View>
            </Pressable>
          )}

          <SectionHeader title="Resumo" subtitle="Seu status atual" />
          <View style={styles.statsRow}>
            <StatCell label="Reservas pendentes" value={pending} />
            <StatCell label="Já retiradas" value={fulfilled} />
          </View>

          <SectionHeader title="Atalhos" subtitle="Acesse as áreas mais usadas" />
          <View style={styles.linksCol}>
            {QUICK_LINKS.map((l, i) => (
              <QuickLinkRow key={l.label} link={l} divider={i < QUICK_LINKS.length - 1} />
            ))}
          </View>

          <SectionHeader title="Saúde" subtitle="Seu tratamento e lembretes" />
          <View style={styles.linksCol}>
            {HEALTH_LINKS.map((l, i) => (
              <QuickLinkRow key={l.label} link={l} divider={i < HEALTH_LINKS.length - 1} />
            ))}
          </View>

          {recentSearches.length > 0 && (
            <>
              <SectionHeader title="Suas buscas recentes" subtitle="Toque para repetir" />
              <View style={styles.chipRow}>
                {recentSearches.map((s) => (
                  <Pressable
                    key={s}
                    onPress={() => setQ(s)}
                    style={({ pressed }) => [styles.chipRecent, pressed && { opacity: 0.7 }]}
                  >
                    <Icon name="search" size={12} color={colors.brand} />
                    <Text style={styles.chipRecentText}>{s}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}

          <SectionHeader title="Buscas comuns" subtitle="Toque para preencher a busca" />
          <View style={styles.chipRow}>
            {SUGGESTIONS.map((s) => (
              <Pressable
                key={s}
                onPress={() => setQ(s)}
                style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.chipText}>{s}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

function Eyebrow({ children }: { children: string }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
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

function QuickLinkRow({
  link,
  divider,
}: {
  link: { icon: IconName; label: string; sub: string; to: string };
  divider: boolean;
}) {
  return (
    <Pressable
      onPress={() => router.push(link.to as any)}
      style={({ pressed }) => [styles.linkRow, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      <View style={styles.linkIcon}>
        <Icon name={link.icon} size={16} color={colors.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.linkLabel}>{link.label}</Text>
        <Text style={styles.linkSub}>{link.sub}</Text>
      </View>
      <Icon name="chevron-right" size={16} color={colors.textSubtle} />
      {divider && <View style={styles.linkDivider} />}
    </Pressable>
  );
}

function SearchResults({
  loading,
  items,
}: {
  loading: boolean;
  items: { id: string; name: string; genericName: string | null; sku: string }[];
}) {
  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Icon name="pill" size={22} color={colors.brand} />}
        title="Nenhum resultado"
        subtitle="Tente outro termo."
      />
    );
  }
  return (
    <View style={{ marginTop: spacing.sm }}>
      <SectionHeader title={`${items.length} resultado${items.length === 1 ? "" : "s"}`} />
      <Card padded={false}>
        {items.map((item, idx) => (
          <Pressable
            key={item.id}
            onPress={() =>
              router.push({ pathname: "/(tabs)/ubs", params: { productId: item.id } })
            }
            style={({ pressed }) => [styles.resultRow, pressed && { backgroundColor: colors.surfaceAlt }]}
          >
            <View style={styles.linkIcon}>
              <Icon name="pill" size={16} color={colors.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.linkLabel}>{item.name}</Text>
              {item.genericName && <Text style={styles.linkSub}>{item.genericName}</Text>}
              <Text style={styles.resultMeta}>SKU {item.sku}</Text>
            </View>
            <Icon name="chevron-right" size={16} color={colors.textSubtle} />
            {idx < items.length - 1 && <View style={styles.linkDivider} />}
          </Pressable>
        ))}
      </Card>
    </View>
  );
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

  searchWrap: { marginTop: spacing.lg },

  sectionHeader: { marginTop: spacing.xl, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: colors.text },
  sectionSub: { ...typography.small, color: colors.textMuted, marginTop: 1 },

  statsRow: { flexDirection: "row", gap: spacing.sm },
  statCell: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 2,
  },
  statLabel: { ...typography.small, color: colors.textMuted },
  statValue: { fontSize: 24, fontWeight: "700", color: colors.text, marginTop: 4 },

  linksCol: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: "hidden",
  },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    position: "relative",
  },
  linkIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  linkLabel: { fontSize: 15, fontWeight: "600", color: colors.text },
  linkSub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  linkDivider: {
    position: "absolute",
    left: spacing.lg + 32 + spacing.md,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },

  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  chipText: { fontSize: 13, fontWeight: "500", color: colors.textSoft },
  chipRecent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.brandLight,
  },
  chipRecentText: { fontSize: 13, fontWeight: "600", color: colors.brandDark },

  loader: { paddingVertical: spacing.xl, alignItems: "center" },

  activeCard: {
    marginTop: spacing.lg,
    backgroundColor: colors.brand,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 6,
  },
  activeTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  activeCode: { color: "#fff", ...typography.small, fontWeight: "700", letterSpacing: 1.5 },
  activeProduct: { color: "#fff", fontSize: 18, fontWeight: "700", marginTop: 4 },
  activeUbs: { color: "rgba(255,255,255,0.85)", ...typography.small, marginTop: 2 },
  activeFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  activeExp: { color: "rgba(255,255,255,0.75)", ...typography.tiny },
  activeCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  activeCtaText: { color: "#fff", fontSize: 12, fontWeight: "600" },

  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    position: "relative",
  },
  resultMeta: { ...typography.tiny, color: colors.textSubtle, marginTop: 2 },
});
