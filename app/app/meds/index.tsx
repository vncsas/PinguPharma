import { useEffect, useMemo, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, Icon, Input } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { prefs, type ActiveMed } from "@/lib/auth";

type Suggestion = { name: string; dose: string; timesPerDay: number };

const SUGGESTIONS: Suggestion[] = [
  { name: "Losartana 50mg", dose: "1 comprimido", timesPerDay: 1 },
  { name: "Metformina 500mg", dose: "1 comprimido", timesPerDay: 2 },
  { name: "Omeprazol 20mg", dose: "1 cápsula", timesPerDay: 1 },
  { name: "Dipirona 500mg", dose: "1 comprimido", timesPerDay: 4 },
  { name: "Amoxicilina 500mg", dose: "1 cápsula", timesPerDay: 3 },
  { name: "Paracetamol 750mg", dose: "1 comprimido", timesPerDay: 3 },
];

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

function doseSchedule(timesPerDay: number): number[] {
  const interval = Math.floor(24 / Math.max(1, timesPerDay));
  const hours = new Set<number>();
  for (let i = 0; i < timesPerDay; i++) {
    hours.add((8 + i * interval) % 24);
  }
  return [...hours].sort((a, b) => a - b);
}

function nextDoseLabel(timesPerDay: number): { label: string; inMinutes: number } {
  const schedule = doseSchedule(timesPerDay);
  const now = new Date();
  const curMin = now.getHours() * 60 + now.getMinutes();
  const nextHour = schedule.find((h) => h * 60 > curMin);
  if (nextHour !== undefined) {
    const diff = nextHour * 60 - curMin;
    return {
      label: `${nextHour.toString().padStart(2, "0")}:00`,
      inMinutes: diff,
    };
  }
  const firstTomorrow = schedule[0];
  const diff = 24 * 60 - curMin + firstTomorrow * 60;
  return { label: `amanhã ${firstTomorrow.toString().padStart(2, "0")}:00`, inMinutes: diff };
}

function fmtIn(min: number): string {
  if (min < 60) return `em ${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m > 0 ? `em ${h}h${m.toString().padStart(2, "0")}` : `em ${h}h`;
}

export default function ActiveMeds() {
  const [meds, setMeds] = useState<ActiveMed[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [prefill, setPrefill] = useState<Suggestion | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    prefs.get().then((p) => setMeds(p.activeMeds ?? []));
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  const nextOverall = useMemo(() => {
    if (meds.length === 0) return null;
    let best: { med: ActiveMed; info: ReturnType<typeof nextDoseLabel> } | null = null;
    for (const m of meds) {
      const info = nextDoseLabel(m.timesPerDay);
      if (!best || info.inMinutes < best.info.inMinutes) best = { med: m, info };
    }
    void tick;
    return best;
  }, [meds, tick]);

  async function removeMed(id: string) {
    const med = meds.find((m) => m.id === id);
    if (!med) return;
    Alert.alert("Remover remédio", `Encerrar o tratamento de ${med.name}?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: async () => {
          const next = meds.filter((m) => m.id !== id);
          setMeds(next);
          await prefs.set({ activeMeds: next });
          if (med.notificationIds?.length) {
            const push = await import("@/lib/push");
            await Promise.all(med.notificationIds.map((nid) => push.cancelReminder(nid)));
          }
        },
      },
    ]);
  }

  async function onSaved(med: ActiveMed) {
    const next = [...meds, med];
    setMeds(next);
    await prefs.set({ activeMeds: next });
    setModalOpen(false);
    setPrefill(null);
  }

  function openWithSuggestion(s: Suggestion) {
    setPrefill(s);
    setModalOpen(true);
  }

  return (
    <Screen title="Meus remédios" subtitle="Tratamento ativo e horários." padded={false}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md }}>
        {meds.length > 0 && nextOverall && (
          <View style={styles.heroCard}>
            <Text style={styles.heroLabel}>PRÓXIMA DOSE</Text>
            <View style={styles.heroRow}>
              <Text style={styles.heroMed} numberOfLines={1}>{nextOverall.med.name}</Text>
            </View>
            <View style={styles.heroTimeRow}>
              <Icon name="clock" size={18} color="#fff" />
              <Text style={styles.heroTime}>{nextOverall.info.label}</Text>
              <Text style={styles.heroIn}>· {fmtIn(nextOverall.info.inMinutes)}</Text>
            </View>
          </View>
        )}

        <View style={styles.statsRow}>
          <StatCell label="Ativos" value={meds.length} />
          <StatCell
            label="Alarmes"
            value={meds.reduce((sum, m) => sum + (m.notificationIds?.length ?? 0), 0)}
          />
          <StatCell
            label="Doses/dia"
            value={meds.reduce((sum, m) => sum + m.timesPerDay, 0)}
          />
        </View>

        <Button
          title="Adicionar remédio"
          onPress={() => {
            setPrefill(null);
            setModalOpen(true);
          }}
          variant="brand"
          fullWidth
          leading={<Icon name="plus" color="#fff" />}
        />

        {meds.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIcon}>
              <Icon name="pill" size={28} color={colors.brand} />
            </View>
            <Text style={styles.emptyTitle}>Comece seu tratamento</Text>
            <Text style={styles.emptySub}>
              Adicione um remédio. Avisamos a cada horário por notificação local.
            </Text>

            <Text style={styles.suggestionLabel}>Sugestões populares</Text>
            <View style={styles.suggestionGrid}>
              {SUGGESTIONS.map((s) => (
                <Pressable
                  key={s.name}
                  onPress={() => openWithSuggestion(s)}
                  style={({ pressed }) => [styles.suggCard, pressed && { opacity: 0.8 }]}
                >
                  <View style={styles.suggIcon}>
                    <Icon name="pill" size={16} color={colors.brand} />
                  </View>
                  <Text style={styles.suggName} numberOfLines={2}>{s.name}</Text>
                  <Text style={styles.suggMeta}>{s.timesPerDay}x/dia</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            {meds.map((m) => {
              const next = nextDoseLabel(m.timesPerDay);
              const schedule = doseSchedule(m.timesPerDay);
              const hasAlarms = (m.notificationIds?.length ?? 0) > 0;
              return (
                <Card key={m.id} style={styles.card}>
                  <View style={styles.cardHead}>
                    <View style={styles.cardIcon}>
                      <Icon name="pill" size={20} color={colors.brand} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardName}>{m.name}</Text>
                      <Text style={styles.cardDose}>{m.dose}</Text>
                    </View>
                    <Pressable
                      onPress={() => removeMed(m.id)}
                      style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.6 }]}
                    >
                      <Icon name="trash" size={16} color={colors.danger} />
                    </Pressable>
                  </View>

                  <View style={styles.nextBox}>
                    <View style={styles.nextLeft}>
                      <Icon name="clock" size={14} color={colors.brand} />
                      <Text style={styles.nextLabel}>Próxima</Text>
                    </View>
                    <Text style={styles.nextTime}>{next.label}</Text>
                    <Text style={styles.nextIn}>{fmtIn(next.inMinutes)}</Text>
                  </View>

                  <View style={styles.scheduleRow}>
                    {schedule.map((h, idx) => (
                      <View key={`${h}-${idx}`} style={styles.scheduleChip}>
                        <Text style={styles.scheduleText}>
                          {h.toString().padStart(2, "0")}:00
                        </Text>
                      </View>
                    ))}
                  </View>

                  {m.notes ? <Text style={styles.cardNotes}>{m.notes}</Text> : null}

                  <View style={styles.cardFoot}>
                    <Badge
                      tone={hasAlarms ? "success" : "neutral"}
                      label={hasAlarms ? `${m.notificationIds!.length} alarmes` : "Sem alarmes"}
                    />
                    <Text style={styles.cardSince}>
                      Desde {new Date(m.startDate).toLocaleDateString("pt-BR")}
                    </Text>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>

      <AddMedModal
        visible={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setPrefill(null);
        }}
        onSaved={onSaved}
        prefill={prefill}
      />
    </Screen>
  );
}

function StatCell({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statCell}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function AddMedModal({
  visible,
  onClose,
  onSaved,
  prefill,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: (m: ActiveMed) => void;
  prefill: Suggestion | null;
}) {
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [timesPerDay, setTimesPerDay] = useState(3);
  const [notes, setNotes] = useState("");
  const [enableAlarms, setEnableAlarms] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (prefill && visible) {
      setName(prefill.name);
      setDose(prefill.dose);
      setTimesPerDay(prefill.timesPerDay);
    } else if (!visible) {
      setName("");
      setDose("");
      setTimesPerDay(3);
      setNotes("");
      setEnableAlarms(true);
    }
  }, [prefill, visible]);

  async function save() {
    if (!name.trim() || !dose.trim()) {
      Alert.alert("Falta info", "Informe nome e dose.");
      return;
    }
    setSaving(true);
    try {
      const id = genId();
      let notificationIds: string[] = [];
      if (enableAlarms) {
        const push = await import("@/lib/push");
        notificationIds = await push.scheduleDailyDoses(name.trim(), id, timesPerDay);
      }
      onSaved({
        id,
        name: name.trim(),
        dose: dose.trim(),
        timesPerDay,
        startDate: new Date().toISOString(),
        notes: notes.trim() || undefined,
        notificationIds,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>{prefill ? "Confirmar remédio" : "Novo remédio"}</Text>
          <Input
            label="Nome"
            value={name}
            onChangeText={setName}
            placeholder="Ex: Losartana 50mg"
          />
          <Input
            label="Dose"
            value={dose}
            onChangeText={setDose}
            placeholder="Ex: 1 comprimido"
          />
          <Text style={styles.modalLabel}>Vezes por dia</Text>
          <View style={styles.timesRow}>
            {[1, 2, 3, 4, 6].map((n) => (
              <Pressable
                key={n}
                onPress={() => setTimesPerDay(n)}
                style={({ pressed }) => [
                  styles.timesChip,
                  timesPerDay === n && styles.timesChipActive,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={[styles.timesText, timesPerDay === n && styles.timesTextActive]}>
                  {n}x
                </Text>
              </Pressable>
            ))}
          </View>
          <Input
            label="Observações"
            value={notes}
            onChangeText={setNotes}
            placeholder="Opcional"
            multiline
          />
          <Pressable
            onPress={() => setEnableAlarms((v) => !v)}
            style={({ pressed }) => [styles.alarmRow, pressed && { opacity: 0.7 }]}
          >
            <Icon
              name={enableAlarms ? "bell" : "bell-off"}
              size={18}
              color={enableAlarms ? colors.brand : colors.textMuted}
            />
            <Text style={styles.alarmText}>
              {enableAlarms ? "Alarmes ativados" : "Sem alarmes"}
            </Text>
            <View style={[styles.switch, enableAlarms && styles.switchOn]}>
              <View style={[styles.switchDot, enableAlarms && styles.switchDotOn]} />
            </View>
          </Pressable>

          <View style={styles.modalActions}>
            <Button title="Cancelar" onPress={onClose} variant="secondary" />
            <Button title={saving ? "Salvando..." : "Salvar"} onPress={save} loading={saving} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: colors.brand,
    padding: spacing.lg,
    borderRadius: radius.lg,
    gap: 6,
  },
  heroLabel: { color: "rgba(255,255,255,0.75)", ...typography.tiny, letterSpacing: 1.2 },
  heroRow: { flexDirection: "row", justifyContent: "space-between" },
  heroMed: { color: "#fff", fontSize: 18, fontWeight: "700", flex: 1 },
  heroTimeRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  heroTime: { color: "#fff", fontSize: 26, fontWeight: "800" },
  heroIn: { color: "rgba(255,255,255,0.85)", ...typography.small },

  statsRow: { flexDirection: "row", gap: spacing.sm },
  statCell: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  statValue: { ...typography.h1, color: colors.text },
  statLabel: { ...typography.tiny, color: colors.textMuted, textTransform: "uppercase" },

  card: { padding: spacing.md, gap: spacing.sm },
  cardHead: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardName: { ...typography.bodyBold, color: colors.text },
  cardDose: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  nextBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.brandSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  nextLeft: { flexDirection: "row", alignItems: "center", gap: 4 },
  nextLabel: { ...typography.tiny, color: colors.brandDark, textTransform: "uppercase" },
  nextTime: { ...typography.bodyBold, color: colors.text, marginLeft: "auto" },
  nextIn: { ...typography.small, color: colors.textMuted },
  scheduleRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  scheduleChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  scheduleText: { ...typography.tiny, color: colors.textSoft, fontVariant: ["tabular-nums"] },
  cardNotes: { ...typography.small, color: colors.textSoft, fontStyle: "italic" },
  cardFoot: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardSince: { ...typography.tiny, color: colors.textSubtle },

  emptyWrap: { alignItems: "center", gap: 8, paddingVertical: spacing.lg },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { ...typography.h2, color: colors.text, marginTop: spacing.sm },
  emptySub: { ...typography.body, color: colors.textMuted, textAlign: "center", paddingHorizontal: spacing.lg },
  suggestionLabel: {
    ...typography.tiny,
    color: colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: spacing.lg,
    alignSelf: "flex-start",
  },
  suggestionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignSelf: "stretch" },
  suggCard: {
    width: "48%",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  suggIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  suggName: { ...typography.bodyBold, color: colors.text, fontSize: 13 },
  suggMeta: { ...typography.tiny, color: colors.textMuted },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  modalTitle: { ...typography.h1, color: colors.text, marginBottom: spacing.sm },
  modalLabel: { ...typography.tiny, color: colors.textMuted, textTransform: "uppercase", marginTop: 4 },

  timesRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  timesChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  timesChipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  timesText: { ...typography.small, fontWeight: "700", color: colors.textSoft },
  timesTextActive: { color: "#fff" },

  alarmRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  alarmText: { ...typography.body, color: colors.text, flex: 1 },
  switch: {
    width: 44,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.border,
    padding: 2,
  },
  switchOn: { backgroundColor: colors.brand },
  switchDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff" },
  switchDotOn: { alignSelf: "flex-end" },

  modalActions: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: spacing.md },
});
