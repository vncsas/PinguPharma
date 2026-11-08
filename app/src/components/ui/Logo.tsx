import { Image, StyleSheet, Text, View } from "react-native";
import { colors, typography } from "../theme";

type Props = { size?: number; showName?: boolean };

export function Logo({ size = 64, showName }: Props) {
  return (
    <View style={styles.wrap}>
      <Image
        source={require("../../../assets/icon.png")}
        style={{ width: size, height: size, borderRadius: size * 0.22 }}
        resizeMode="contain"
      />
      {showName && <Text style={styles.name}>PinguPharma</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: 10 },
  name: { ...typography.h1, color: colors.text, letterSpacing: -0.4 },
});
