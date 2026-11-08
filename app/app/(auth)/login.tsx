import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Button, Input, Icon, Logo } from "@/components/ui";
import { colors, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import { auth } from "@/lib/auth";

function maskCpf(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

export default function Login() {
  const [cpf, setCpf] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    const digits = cpf.replace(/\D/g, "");
    if (!digits || digits.length !== 11 || !password) {
      setError("Informe CPF (11 dígitos) e senha.");
      return;
    }
    setLoading(true);
    try {
      const res = await portalApi.login({ cpf: digits, password });
      await auth.setToken(res.token);
      import("@/lib/push")
        .then((m) => m.registerPushToken().catch(() => null))
        .catch(() => null);
      router.replace("/(tabs)/home");
    } catch (err: any) {
      setError(err?.message ?? "Credenciais inválidas.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <View style={styles.hero}>
        <Logo size={88} />
        <Text style={styles.eyebrow}>Entrar</Text>
        <Text style={styles.title}>Acesse sua conta</Text>
        <Text style={styles.subtitle}>Reserve medicamentos em UBS próximas.</Text>
      </View>

      <View style={styles.form}>
        <Input
          label="CPF"
          value={cpf}
          onChangeText={(t) => setCpf(maskCpf(t))}
          keyboardType="number-pad"
          placeholder="000.000.000-00"
          leading={<Icon name="user" />}
          maxLength={14}
        />
        <Input
          label="Senha"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Sua senha"
          leading={<Icon name="lock" />}
        />
        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        <Button
          title={loading ? "Entrando…" : "Entrar"}
          onPress={onSubmit}
          loading={loading}
          size="lg"
          fullWidth
          trailing={!loading ? <Icon name="arrow-right" color="#fff" /> : undefined}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerMuted}>Não tem conta?</Text>
        <Link href="/(auth)/register" style={styles.footerLink}>
          Criar conta
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: 4, paddingTop: spacing.xl, marginBottom: spacing.xl },
  eyebrow: {
    ...typography.tiny,
    color: colors.brand,
    textTransform: "uppercase",
    marginTop: spacing.lg,
  },
  title: { ...typography.display, color: colors.text, textAlign: "center" },
  subtitle: { ...typography.body, color: colors.textMuted, textAlign: "center", maxWidth: 300 },
  form: { gap: spacing.md, marginBottom: spacing.lg },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  errorText: { color: colors.danger, ...typography.small, fontWeight: "600" },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: spacing.md,
  },
  footerMuted: { ...typography.body, color: colors.textMuted },
  footerLink: { ...typography.bodyBold, color: colors.brand },
});
