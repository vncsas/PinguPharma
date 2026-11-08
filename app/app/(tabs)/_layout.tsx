import { Tabs } from "expo-router";
import { Icon, IconName } from "@/components/ui";
import { colors } from "@/components/theme";

function tabIcon(name: IconName) {
  return ({ color, focused }: { color: string; focused: boolean }) => (
    <Icon name={name} size={focused ? 24 : 22} color={color} />
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 10,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textSubtle,
      }}
    >
      <Tabs.Screen name="home" options={{ title: "Buscar", tabBarIcon: tabIcon("search") }} />
      <Tabs.Screen name="ubs" options={{ title: "UBS", tabBarIcon: tabIcon("pin") }} />
      <Tabs.Screen name="reservations" options={{ title: "Reservas", tabBarIcon: tabIcon("clipboard") }} />
      <Tabs.Screen name="profile" options={{ title: "Perfil", tabBarIcon: tabIcon("user") }} />
    </Tabs>
  );
}
