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
import { Card, EmptyState, Icon, Input } from "@/components/ui";
import type { IconName } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";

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
  { icon: "bell", label: "Avisos de reposição", sub: "Notificação quando chegar estoque", to: "/watchlist" },
];

export default function Home() {
  const [q, setQ] = useState("");
  const debounced = useDebounced(q);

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
  const pending = (myReservations.data ?? []).filter((r) => r.status === "PENDING").length;
  const fulfilled = (myReservations.data ?? []).filter((r) => r.status === "FULFILLED").length;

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

  loader: { paddingVertical: spacing.xl, alignItems: "center" },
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
