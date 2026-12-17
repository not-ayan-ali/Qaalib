import * as Location from "expo-location";

import { hijriOffsetFor } from "./hijri";
import { useStore } from "./store";

/**
 * Asks for location and returns coordinates plus a city name when one is found, or null if refused.
 * Until the user picks a Hijri adjustment themselves, it also sets one for the country found.
 */
export async function locate() {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) return null;
  const position =
    (await Location.getLastKnownPositionAsync({ maxAge: 24 * 3600 * 1000 })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
  const coords = { latitude: position.coords.latitude, longitude: position.coords.longitude };
  // The city is only a label; offline or unsupported lookups just leave it out.
  const [address] = await Location.reverseGeocodeAsync(coords).catch(() => []);
  const place = address?.city ?? address?.region ?? null;
  if (!address || !useStore.getState().hijriAuto) return { coords, place };
  return { coords, place, hijriOffset: hijriOffsetFor(address.isoCountryCode) };
}
