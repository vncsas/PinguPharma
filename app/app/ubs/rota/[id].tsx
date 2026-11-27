import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";
import { useQuery } from "@tanstack/react-query";
import { Screen } from "@/components/Screen";
import { Button, Icon } from "@/components/ui";
import { colors, radius, shadow, spacing, typography } from "@/components/theme";
import { portalApi } from "@/features/portal/api";

type LatLng = { latitude: number; longitude: number };

type RouteResult = {
  coords: LatLng[];
  distanceM: number;
  durationS: number;
};

async function fetchOsrmRoute(origin: LatLng, dest: LatLng): Promise<RouteResult> {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${origin.longitude},${origin.latitude};${dest.longitude},${dest.latitude}` +
    `?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
  const json = await res.json();
  const r = json.routes?.[0];
  if (!r) throw new Error("Sem rota disponível");
  const coords: LatLng[] = (r.geometry.coordinates as [number, number][]).map(
    ([lng, lat]) => ({ latitude: lat, longitude: lng }),
  );
  return { coords, distanceM: r.distance, durationS: r.duration };
}

function formatKm(m: number) {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

function formatMin(s: number) {
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return `${h}h${r.toString().padStart(2, "0")}`;
}

export default function UBSRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [origin, setOrigin] = useState<LatLng | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const mapRef = useRef<MapView | null>(null);

  const ubsQ = useQuery({
    queryKey: ["ubs", id],
    queryFn: () => portalApi.getUBS(id!),
    enabled: !!id,
  });

  useEffect(() => {
    (async () => {
      try {
        const p = await Location.requestForegroundPermissionsAsync();
        if (p.status !== "granted") {
          setLocError("Permissão de localização negada.");
          return;
        }
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setOrigin({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      } catch (e: any) {
        setLocError(e?.message ?? "Falha ao obter localização.");
      }
    })();
  }, []);

  const dest = useMemo<LatLng | null>(() => {
    const u = ubsQ.data?.ubs;
    if (!u) return null;
    return { latitude: u.latitude, longitude: u.longitude };
  }, [ubsQ.data]);

  const routeQ = useQuery({
    queryKey: ["route", origin?.latitude, origin?.longitude, dest?.latitude, dest?.longitude],
    queryFn: () => fetchOsrmRoute(origin!, dest!),
    enabled: !!origin && !!dest,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!routeQ.data || !mapRef.current) return;
    const pts = routeQ.data.coords;
    if (pts.length < 2) return;
    mapRef.current.fitToCoordinates(pts, {
      edgePadding: { top: 120, right: 60, bottom: 220, left: 60 },
      animated: true,
    });
  }, [routeQ.data]);

  const initialRegion = useMemo(() => {
    const d = dest ?? { latitude: -22.2168, longitude: -49.9460 };
    return { latitude: d.latitude, longitude: d.longitude, latitudeDelta: 0.05, longitudeDelta: 0.05 };
  }, [dest]);

  function openExternal() {
    if (!dest) return;
    const label = encodeURIComponent(ubsQ.data?.ubs.name ?? "UBS");
    const url =
      Platform.OS === "ios"
        ? `maps://?q=${label}&ll=${dest.latitude},${dest.longitude}`
        : `geo:${dest.latitude},${dest.longitude}?q=${dest.latitude},${dest.longitude}(${label})`;
    const fallback = `https://www.google.com/maps/dir/?api=1&destination=${dest.latitude},${dest.longitude}`;
    Linking.openURL(url).catch(() => Linking.openURL(fallback));
  }

  const loading = ubsQ.isLoading || (!origin && !locError) || routeQ.isLoading;
  const hasRoute = !!routeQ.data;

  return (
    <Screen padded={false}>
      <View style={styles.wrap}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          provider={PROVIDER_DEFAULT}
          initialRegion={initialRegion}
          showsUserLocation
          showsMyLocationButton={false}
        >
          {dest && (
            <Marker
              coordinate={dest}
              title={ubsQ.data?.ubs.name ?? "UBS"}
              description={ubsQ.data?.ubs.address}
              pinColor={colors.brand}
            />
          )}
          {origin && !hasRoute && (
            <Marker coordinate={origin} title="Você" pinColor={colors.accentRose} />
          )}
          {hasRoute && (
            <Polyline
              coordinates={routeQ.data!.coords}
              strokeColor={colors.brand}
              strokeWidth={5}
            />
          )}
        </MapView>

        {loading && (
          <View style={styles.loaderOverlay} pointerEvents="none">
            <View style={styles.loaderCard}>
              <ActivityIndicator color={colors.brand} />
              <Text style={styles.loaderText}>
                {ubsQ.isLoading
                  ? "Buscando UBS…"
                  : !origin
                  ? "Obtendo localização…"
                  : "Traçando rota…"}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.header}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {ubsQ.data?.ubs.name ?? "Rota"}
          </Text>
          {ubsQ.data?.ubs.address && (
            <Text style={styles.headerSub} numberOfLines={1}>
              {ubsQ.data.ubs.address}
            </Text>
          )}
        </View>

        <View style={styles.footer}>
          {hasRoute ? (
            <View style={styles.metrics}>
              <View style={styles.metric}>
                <Icon name="pin" size={16} color={colors.brand} />
                <Text style={styles.metricValue}>{formatKm(routeQ.data!.distanceM)}</Text>
                <Text style={styles.metricLabel}>distância</Text>
              </View>
              <View style={styles.metricDivider} />
              <View style={styles.metric}>
                <Icon name="clock" size={16} color={colors.brand} />
                <Text style={styles.metricValue}>{formatMin(routeQ.data!.durationS)}</Text>
                <Text style={styles.metricLabel}>de carro</Text>
              </View>
            </View>
          ) : locError ? (
            <Text style={styles.errText}>{locError}</Text>
          ) : routeQ.isError ? (
            <View style={{ gap: 8 }}>
              <Text style={styles.errText}>Não foi possível traçar a rota.</Text>
              <Pressable onPress={() => routeQ.refetch()} style={styles.retryBtn}>
                <Text style={styles.retryText}>Tentar de novo</Text>
              </Pressable>
            </View>
          ) : null}

          <Button
            title="Abrir no app de mapas"
            onPress={openExternal}
            variant="secondary"
            fullWidth
            leading={<Icon name="map" color={colors.brand} />}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  header: {
    position: "absolute",
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
  headerTitle: { ...typography.bodyBold, color: colors.text },
  headerSub: { ...typography.small, color: colors.textMuted, marginTop: 2 },
  loaderOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  loaderCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...shadow.card,
  },
  loaderText: { ...typography.small, color: colors.text },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  metrics: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  metric: { flex: 1, alignItems: "center", gap: 2 },
  metricValue: { ...typography.h2, color: colors.text },
  metricLabel: { ...typography.tiny, color: colors.textMuted },
  metricDivider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border, height: 36 },
  errText: { ...typography.small, color: colors.danger, textAlign: "center" },
  retryBtn: { alignSelf: "center", paddingHorizontal: 16, paddingVertical: 8 },
  retryText: { ...typography.bodyBold, color: colors.brand },
});
