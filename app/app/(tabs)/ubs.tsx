import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Location from "expo-location";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { Screen } from "@/components/Screen";
import { Badge, Button, Icon } from "@/components/ui";
import { colors, radius, shadow, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";
import { prefs } from "@/lib/auth";

const FALLBACK_COORDS = { lat: -23.5505, lon: -46.6333 };
const RADIUS_OPTIONS = [10, 50, 200, 500, 1000] as const;
type RadiusOption = (typeof RADIUS_OPTIONS)[number];

export default function NearbyUBS() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [permError, setPermError] = useState<string | null>(null);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [loadingLoc, setLoadingLoc] = useState(true);
  const [radiusKm, setRadiusKm] = useState<RadiusOption>(200);
  const [autoExpanded, setAutoExpanded] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(!!productId);
  const mapRef = useRef<MapView | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  async function openSettings() {
    try {
      if (Platform.OS === "ios") await Linking.openURL("app-settings:");
      else await Linking.openSettings();
    } catch {
      Alert.alert("Abra manualmente", "Configurações > Permissões > Localização.");
    }
  }

  async function requestLocation() {
    setPermError(null);
    setLoadingLoc(true);
    try {
      const existing = await Location.getForegroundPermissionsAsync();
      let status = existing.status;
      let canAsk = existing.canAskAgain;
      if (status !== "granted") {
        const req = await Location.requestForegroundPermissionsAsync();
        status = req.status;
        canAsk = req.canAskAgain;
      }
      setCanAskAgain(canAsk);
      if (status !== "granted") {
        setPermError(canAsk ? "Localização negada." : "Permissão bloqueada.");
        setCoords(FALLBACK_COORDS);
        setUsingFallback(true);
        setLoadingLoc(false);
        return;
      }
      const servicesOn = await Location.hasServicesEnabledAsync();
      if (!servicesOn) {
        setPermError("GPS desligado.");
        setCoords(FALLBACK_COORDS);
        setUsingFallback(true);
        setLoadingLoc(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      setUsingFallback(false);
    } catch (e: any) {
      setPermError(e?.message ?? "Falha ao obter localização.");
      setCoords(FALLBACK_COORDS);
      setUsingFallback(true);
    } finally {
      setLoadingLoc(false);
    }
  }

  useEffect(() => {
    requestLocation();
    prefs.get().then((p) => {
      if (p.defaultRadiusKm) setRadiusKm(p.defaultRadiusKm);
    });
  }, []);

  function changeRadius(r: RadiusOption) {
    setRadiusKm(r);
    prefs.set({ defaultRadiusKm: r }).catch(() => null);
  }

  function centerOnSP() {
    setCoords(FALLBACK_COORDS);
    setUsingFallback(true);
    setPermError(null);
    mapRef.current?.animateToRegion(
      { latitude: FALLBACK_COORDS.lat, longitude: FALLBACK_COORDS.lon, latitudeDelta: 0.5, longitudeDelta: 0.5 },
      600,
    );
  }

  const nearby = useQuery({
    queryKey: ["nearbyUBS", coords?.lat, coords?.lon, productId, radiusKm, onlyInStock],
    queryFn: () =>
      portalApi.nearbyUBS({
        lat: coords!.lat,
        lon: coords!.lon,
        productId,
        radiusKm,
        onlyInStock: productId ? onlyInStock : undefined,
      }),
    enabled: !!coords,
  });

  const items = nearby.data ?? [];

  useEffect(() => {
    if (nearby.isSuccess && items.length === 0) {
      const idx = RADIUS_OPTIONS.indexOf(radiusKm);
      const next = RADIUS_OPTIONS[idx + 1];
      if (next) {
        setRadiusKm(next);
        setAutoExpanded(true);
        prefs.set({ defaultRadiusKm: next }).catch(() => null);
      }
    }
    if (items.length > 0 && autoExpanded) {
      setAutoExpanded(false);
    }
  }, [nearby.isSuccess, items.length]);

  const region = useMemo(() => {
    if (!coords) return undefined;
    if (items.length === 0) {
      return {
        latitude: coords.lat,
        longitude: coords.lon,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1,
      };
    }
    const lats = [coords.lat, ...items.map((u) => u.latitude)];
    const lons = [coords.lon, ...items.map((u) => u.longitude)];
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLon + maxLon) / 2,
      latitudeDelta: Math.max(0.04, (maxLat - minLat) * 1.4),
      longitudeDelta: Math.max(0.04, (maxLon - minLon) * 1.4),
    };
  }, [coords, items]);

  function focusUBS(u: { id: string; latitude: number; longitude: number }) {
    setSelected(u.id);
    mapRef.current?.animateToRegion(
      {
        latitude: u.latitude,
        longitude: u.longitude,
        latitudeDelta: 0.015,
        longitudeDelta: 0.015,
      },
      450
    );
  }

  return (
    <Screen padded={false}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Rede pública</Text>
        <Text style={styles.title}>UBS próximas</Text>
        <Text style={styles.subtitle}>
          {items.length} unidade{items.length === 1 ? "" : "s"} · raio {radiusKm} km
          {productId ? (onlyInStock ? " · só com estoque" : " · filtrado") : ""}
        </Text>

        <View style={styles.radiusRow}>
          {RADIUS_OPTIONS.map((r) => (
            <Pressable
              key={r}
              onPress={() => changeRadius(r)}
              style={({ pressed }) => [
                styles.radiusChip,
                radiusKm === r && styles.radiusChipActive,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[styles.radiusText, radiusKm === r && styles.radiusTextActive]}>
                {r}km
              </Text>
            </Pressable>
          ))}
          {productId && (
            <Pressable
              onPress={() => setOnlyInStock((v) => !v)}
              style={({ pressed }) => [
                styles.radiusChip,
                onlyInStock && styles.radiusChipActive,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[styles.radiusText, onlyInStock && styles.radiusTextActive]}>
                Com estoque
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {usingFallback && (
        <View style={styles.permBar}>
          <Icon name="pin" size={16} color={colors.warning} />
          <Text style={styles.permBarText} numberOfLines={1}>
            {permError ?? "Localização indisponível"} — mostrando região de referência
          </Text>
          {canAskAgain ? (
            <Button title="Ativar" onPress={requestLocation} variant="secondary" />
          ) : (
            <Button title="Config" onPress={openSettings} variant="secondary" />
          )}
        </View>
      )}

      <View style={styles.mapWrap}>
        {!coords ? (
          <View style={styles.mapLoader}>
            <ActivityIndicator color={colors.brand} />
            <Text style={styles.mapLoaderText}>
              {loadingLoc ? "Obtendo localização…" : "Preparando mapa…"}
            </Text>
          </View>
        ) : (
          <>
            <MapView
              ref={mapRef}
              style={styles.map}
              provider={PROVIDER_DEFAULT}
              initialRegion={region}
              showsUserLocation={!usingFallback}
              showsMyLocationButton={false}
            >
              {usingFallback && (
                <Marker
                  coordinate={{ latitude: coords.lat, longitude: coords.lon }}
                  title="Centro de referência"
                  pinColor={colors.textMuted}
                />
              )}
              {items.map((u) => (
                <Marker
                  key={u.id}
                  coordinate={{ latitude: u.latitude, longitude: u.longitude }}
                  title={u.name}
                  description={`${u.address} · ${u.city}/${u.state}`}
                  pinColor={selected === u.id ? colors.accentRose : colors.brand}
                  onPress={() => setSelected(u.id)}
                />
              ))}
            </MapView>

            <Pressable
              onPress={requestLocation}
              style={({ pressed }) => [styles.fab, pressed && { opacity: 0.8 }]}
            >
              <Icon name="pin" size={18} color={colors.brand} />
            </Pressable>
          </>
        )}

        {coords && !nearby.isLoading && items.length === 0 && (
          <View style={styles.emptyOverlay}>
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Icon name="pin" size={22} color={colors.brand} />
              </View>
              <Text style={styles.emptyTitle}>Nenhuma UBS no raio de {radiusKm} km</Text>
              <Text style={styles.emptySub}>
                {onlyInStock
                  ? "Tente desmarcar o filtro de estoque ou aumentar o raio."
                  : "Aumente o raio ou tente outra região."}
              </Text>
              <Text style={styles.emptyDebug}>
                {usingFallback ? "📍 fallback" : "📍 GPS"} {coords?.lat.toFixed(4)}, {coords?.lon.toFixed(4)}
              </Text>
              <View style={styles.emptyActions}>
                {radiusKm < 1000 && (
                  <Button
                    title={`Aumentar p/ ${
                      RADIUS_OPTIONS[RADIUS_OPTIONS.indexOf(radiusKm) + 1] ?? 1000
                    } km`}
                    onPress={() =>
                      setRadiusKm(
                        RADIUS_OPTIONS[RADIUS_OPTIONS.indexOf(radiusKm) + 1] ?? 1000,
                      )
                    }
                    variant="secondary"
                  />
                )}
                {onlyInStock && (
                  <Button
                    title="Mostrar todas"
                    onPress={() => setOnlyInStock(false)}
                    variant="secondary"
                  />
                )}
              </View>
            </View>
          </View>
        )}

        {items.length > 0 && (
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <FlatList
              data={items}
              keyExtractor={(u) => u.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sheetList}
              renderItem={({ item, index }) => {
                const active = selected === item.id;
                return (
                  <Pressable
                    onPress={() => focusUBS(item)}
                    style={({ pressed }) => [
                      styles.card,
                      active && styles.cardActive,
                      pressed && { opacity: 0.9 },
                    ]}
                  >
                    <View style={styles.cardTopRow}>
                      <View style={styles.cardIcon}>
                        <Icon name="pin" size={14} color={colors.brand} />
                      </View>
                      {index === 0 && items.length > 1 && (
                        <Badge tone="brand" label="Mais perto" />
                      )}
                    </View>
                    <Text style={styles.cardName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.cardAddr} numberOfLines={1}>
                      {item.address}
                    </Text>
                    <Text style={styles.cardCity} numberOfLines={1}>
                      {item.city}/{item.state}
                    </Text>
                    <View style={styles.cardFooter}>
                      {item.distanceKm !== undefined && (
                        <Text style={styles.cardDist}>{item.distanceKm.toFixed(1)} km</Text>
                      )}
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: "/ubs/[id]",
                            params: { id: item.id, productId: productId ?? "" },
                          })
                        }
                        style={({ pressed }) => [styles.cardBtn, pressed && { opacity: 0.8 }]}
                      >
                        <Text style={styles.cardBtnText}>Ver detalhes</Text>
                        <Icon name="arrow-right" size={12} color="#fff" />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              }}
            />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm },
  eyebrow: {
    ...typography.tiny,
    color: colors.brand,
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  title: { ...typography.h1, color: colors.text, marginTop: 2 },
  subtitle: { ...typography.small, color: colors.textMuted, marginTop: 2 },

  permBar: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    backgroundColor: colors.warningSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.warning,
    borderRadius: radius.md,
  },
  permBarText: { flex: 1, ...typography.small, color: colors.textSoft },

  mapWrap: { flex: 1, position: "relative", overflow: "hidden" },
  map: { flex: 1 },
  mapLoader: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  mapLoaderText: { ...typography.small, color: colors.textMuted },

  fab: {
    position: "absolute",
    right: spacing.lg,
    top: spacing.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.pop,
  },

  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: 8,
    paddingBottom: spacing.md,
    ...shadow.pop,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: 10,
  },
  sheetList: { paddingHorizontal: spacing.lg, gap: 10 },

  card: {
    width: 240,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 2,
  },
  cardActive: { borderColor: colors.brand, borderWidth: 2 },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  cardIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardName: { fontSize: 14, fontWeight: "700", color: colors.text },
  cardAddr: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  cardCity: { ...typography.tiny, color: colors.textSubtle, marginTop: 1 },
  cardFooter: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardDist: { ...typography.small, fontWeight: "700", color: colors.brand },
  cardBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brand,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  cardBtnText: { color: "#fff", fontSize: 12, fontWeight: "600" },

  radiusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: spacing.sm,
  },
  radiusChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  radiusChipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  radiusText: { ...typography.small, fontWeight: "600", color: colors.textSoft },
  radiusTextActive: { color: "#fff" },

  emptyOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: 8,
    alignItems: "center",
    ...shadow.pop,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { ...typography.h2, color: colors.text, textAlign: "center" },
  emptySub: {
    ...typography.small,
    color: colors.textMuted,
    textAlign: "center",
    marginBottom: 6,
  },
  emptyDebug: {
    ...typography.tiny,
    color: colors.textSubtle,
    textAlign: "center",
    fontFamily: "monospace",
    marginBottom: 6,
  },
  emptyActions: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" },
});
