import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useMemo } from "react";
import { colors } from "@/components/theme";

export default function RootLayout() {
  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, staleTime: 30_000 },
        },
      }),
    []
  );

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: "700" },
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="reservations/[id]" options={{ headerShown: true, title: "Reserva" }} />
          <Stack.Screen name="ubs/[id]" options={{ headerShown: true, title: "UBS" }} />
          <Stack.Screen name="ubs/rota/[id]" options={{ headerShown: true, title: "Rota" }} />
          <Stack.Screen name="watchlist/index" options={{ headerShown: true, title: "Avisos" }} />
          <Stack.Screen name="meds/index" options={{ headerShown: true, title: "Meus remédios" }} />
          <Stack.Screen name="catalog/index" options={{ headerShown: true, title: "Catálogo" }} />
          <Stack.Screen name="history/index" options={{ headerShown: true, title: "Histórico" }} />
          <Stack.Screen name="queue/[id]" options={{ headerShown: true, title: "Fila virtual" }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
