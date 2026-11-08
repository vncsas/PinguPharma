import { useEffect, useState } from "react";
import { Alert, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { Badge, Button, Card, EmptyState, Icon, Input } from "@/components/ui";
import { colors, radius, spacing, typography } from "@/components/theme";
import { prefs, type ActiveMed } from "@/lib/auth";

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

function fmtDose(m: ActiveMed): string {
  return `${m.timesPerDay}x/dia · ${m.dose}`;
}

export default function ActiveMeds() {
  const [meds, setMeds] = useState<ActiveMed[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    prefs.get().then((p) => setMeds(p.activeMeds ?? []));
  }, []);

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
  }

  return (
    <Screen title="Meus remédios" subtitle="Lista do tratamento ativo e horários." padded={false}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
        <Button
          title="Adicionar remédio"
          onPress={() => setModalOpen(true)}
          variant="brand"
          fullWidth
          leading={<Icon name="plus" color="#fff" />}
        />
      </View>

      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm, flex: 1 }}>
        {meds.length === 0 ? (
          <EmptyState
            icon={<Icon name="pill" size={22} color={colors.brand} />}
            title="Nenhum remédio ativo"
            subtitle="Adicione os medicamentos em uso para receber alarmes nos horários corretos."
          />
        ) : (
          meds.map((m) => (
            <Card key={m.id} style={styles.card}>
              <View style={styles.row}>
                <View style={styles.icon}>
                  <Icon name="pill" size={20} color={colors.brand} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{m.name}</Text>
                  <Text style={styles.meta}>{fmtDose(m)}</Text>
                  {m.notes ? <Text style={styles.notes}>{m.notes}</Text> : null}
                  {(m.notificationIds?.length ?? 0) > 0 && (
                    <View style={{ marginTop: 6, alignSelf: "flex-start" }}>
                      <Badge tone="success" label={`${m.notificationIds!.length} alarme${m.notificationIds!.length === 1 ? "" : "s"}`} />
                    </View>
                  )}
                </View>
                <Pressable
                  onPress={() => removeMed(m.id)}
                  style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.6 }]}
                >
                  <Icon name="trash" size={16} color={colors.danger} />
                </Pressable>
              </View>
            </Card>
          ))
        )}
      </View>

      <AddMedModal visible={modalOpen} onClose={() => setModalOpen(false)} onSaved={onSaved} />
    </Screen>
  );
}

function AddMedModal({
  visible,
  onClose,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: (m: ActiveMed) => void;
}) {
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [timesPerDay, setTimesPerDay] = useState(3);
  const [notes, setNotes] = useState("");
  const [enableAlarms, setEnableAlarms] = useState(true);
  const [saving, setSaving] = useState(false);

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
      setName("");
      setDose("");
      setTimesPerDay(3);
      setNotes("");
      setEnableAlarms(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>Novo remédio</Text>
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
  card: { padding: spacing.md },
  row: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { ...typography.bodyBold, color: colors.text },
  meta: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  notes: { ...typography.small, color: colors.textSoft, marginTop: 4, fontStyle: "italic" },
  removeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },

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
