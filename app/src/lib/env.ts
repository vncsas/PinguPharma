const fromEnv = process.env.EXPO_PUBLIC_API_BASE_URL;

if (!fromEnv) {
  console.warn(
    "[env] EXPO_PUBLIC_API_BASE_URL não definido. Copie app/.env.example para app/.env e aponte para o IP da sua máquina."
  );
}

export const env = {
  apiBaseUrl: fromEnv ?? "http://localhost:3333/api/v1",
};
