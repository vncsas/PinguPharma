import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { Screen } from "@/components/Screen";
import { Button, Icon, Input, Logo } from "@/components/ui";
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
function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10) return d.replace(/(\d{2})(\d{4})(\d{0,4}).*/, "($1) $2-$3").replace(/-$/, "");
  return d.replace(/(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3").replace(/-$/, "");
}

export default function Register() {
  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setError(null);
    const digits = cpf.replace(/\D/g, "");
    if (!name.trim() || digits.length !== 11 || password.length < 6) {
      setError("Nome, CPF (11 dígitos) e senha (>= 6) obrigatórios.");
      return;
    }
    setLoading(true);
    try {
      const res = await portalApi.register({
        name: name.trim(),
        cpf: digits,
        password,
        email: email.trim() || undefined,
        phone: phone.replace(/\D/g, "") || undefined,
      });
      await auth.setToken(res.token);
      router.replace("/(tabs)/home");
    } catch (err: any) {
      setError(err?.message ?? "Falha no cadastro.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <View style={styles.hero}>
        <Logo size={72} />
        <Text style={styles.eyebrow}>Nova conta</Text>
        <Text style={styles.title}>Crie seu acesso</Text>
      </View>

      <View style={styles.form}>
        <Input
          label="Nome completo"
          value={name}
          onChangeText={setName}
          placeholder="Como está no CPF"
          leading={<Icon name="user" />}
          autoCapitalize="words"
        />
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
          label="E-mail (opcional)"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="voce@email.com"
          leading={<Icon name="mail" />}
        />
        <Input
          label="Telefone (opcional)"
          value={phone}
          onChangeText={(t) => setPhone(maskPhone(t))}
          keyboardType="phone-pad"
          placeholder="(99) 99999-9999"
          leading={<Icon name="phone" />}
          maxLength={15}
        />
        <Input
          label="Senha"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Mínimo 6 caracteres"
          leading={<Icon name="lock" />}
        />

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Button
          title={loading ? "Enviando…" : "Cadastrar"}
          onPress={onSubmit}
          loading={loading}
          size="lg"
          fullWidth
          trailing={!loading ? <Icon name="arrow-right" color="#fff" /> : undefined}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerMuted}>Já tem conta?</Text>
        <Link href="/(auth)/login" style={styles.footerLink}>
          Entrar
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", gap: 4, marginBottom: spacing.lg },
  eyebrow: {
    ...typography.tiny,
    color: colors.brand,
    textTransform: "uppercase",
    marginTop: spacing.md,
  },
  title: { ...typography.h1, color: colors.text, textAlign: "center" },
  form: { gap: spacing.md },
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
    marginTop: spacing.lg,
  },
  footerMuted: { ...typography.body, color: colors.textMuted },
  footerLink: { ...typography.bodyBold, color: colors.brand },
});
