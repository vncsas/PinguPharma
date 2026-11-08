import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { auth } from "@/lib/auth";
import { colors } from "@/components/theme";

export default function Index() {
  const [state, setState] = useState<"loading" | "in" | "out">("loading");

  useEffect(() => {
    auth.getToken().then((t) => setState(t ? "in" : "out"));
  }, []);

  if (state === "loading") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }

  return state === "in" ? <Redirect href="/(tabs)/home" /> : <Redirect href="/(auth)/login" />;
}
