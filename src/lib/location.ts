import * as Location from "expo-location";

/** Asks for location and returns coordinates plus a city name when one is found, or null if refused. */
export async function locate() {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;
  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: 24 * 3600 * 1000 })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
  const coords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
  // The city is only a label; offline or unsupported lookups just leave it out.
  const [address] = await Location.reverseGeocodeAsync(coords).catch(() => []);
  return { coords, place: address?.city ?? address?.region ?? null };
}
