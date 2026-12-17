import * as Location from "expo-location";

/** Asks for location and returns coordinates, or null if refused. */
export async function locate() {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;
  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: 24 * 3600 * 1000 })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
}
