import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, G, Line, Polygon, Rect } from "react-native-svg";

import { qiblaBearing } from "@/lib/prayer";
import { useStore } from "@/lib/store";

const OCHRE = "#d4a373";
const ALIGNED_WITHIN = 5; // degrees

export default function Qibla() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const coords = useStore((s) => s.coords);
  const [heading, setHeading] = useState<{ degrees: number; accuracy: number } | null>(null);
  const [noSensor, setNoSensor] = useState(false);

  useEffect(() => {
    let sub: Location.LocationSubscription | undefined;
    Location.watchHeadingAsync(
      (h) =>
        setHeading({
          degrees: h.trueHeading >= 0 ? h.trueHeading : h.magHeading,
          accuracy: h.accuracy,
        }),
      () => setNoSensor(true),
    )
      .then((s) => (sub = s))
      .catch(() => setNoSensor(true));
    return () => sub?.remove();
  }, []);

  if (!coords) {
    return (
      <View className="bg-surface flex-1 items-center justify-center px-6">
        <Text className="font-body text-body-md text-on-surface-variant text-center">
          {t("today.noLocation")}
        </Text>
      </View>
    );
  }

  const qibla = qiblaBearing(coords);
  const turn = heading ? (((qibla - heading.degrees) % 360) + 360) % 360 : 0; // needle angle on screen
  const aligned = heading !== null && (turn < ALIGNED_WITHIN || turn > 360 - ALIGNED_WITHIN);

  return (
    <View
      className="bg-surface flex-1 justify-between px-6"
      style={{ paddingTop: insets.top + 48, paddingBottom: insets.bottom + 40 }}
    >
      <View className="items-center gap-1.5">
        <Text className="font-label text-label-caps text-on-surface-variant uppercase">
          {t("qibla.label")}
        </Text>
        <Text className="font-display text-display-lg text-primary-container tabular-nums">
          {t("qibla.degrees", { degrees: Math.round(qibla) })}
        </Text>
        <Text className="font-body text-body-md text-on-surface-variant text-center">
          {noSensor ? t("qibla.noCompass") : t("qibla.turn")}
        </Text>
      </View>

      <View
        className="items-center"
        accessibilityLabel={`${t("qibla.label")} ${Math.round(qibla)}°`}
      >
        {/* The dial stays still with the phone; only the needle turns to point at the Qibla. */}
        <Svg width={300} height={300} viewBox="0 0 300 300">
          {/* Phone's forward direction */}
          <Polygon points="150,12 145,3 155,3" fill={OCHRE} />
          <Circle cx={150} cy={150} r={134} stroke="#9c8e82" strokeWidth={1} fill="none" />
          {Array.from({ length: 72 }, (_, i) => (
            <Line
              key={i}
              x1={150}
              y1={16}
              x2={150}
              y2={i % 6 === 0 ? 28 : 22}
              stroke={i % 6 === 0 ? "#d4c4b7" : "#50453b"}
              strokeWidth={1}
              transform={`rotate(${i * 5} 150 150)`}
            />
          ))}
        </Svg>
        {/* A native transform, so the needle follows every heading update. */}
        <View
          pointerEvents="none"
          className="absolute h-[300px] w-[300px]"
          style={{ transform: [{ rotate: `${turn}deg` }] }}
        >
          <Svg width={300} height={300} viewBox="0 0 300 300">
            <G stroke={OCHRE} strokeWidth={1.5}>
              <Line x1={150} y1={150} x2={150} y2={50} />
              <Rect x={144} y={38} width={12} height={12} rx={1} fill="none" />
              <Circle cx={150} cy={150} r={4} fill="#17130f" />
            </G>
          </Svg>
        </View>
      </View>

      <View className="items-center gap-4">
        {aligned ? (
          <Text className="bg-secondary-container font-label text-label-caps text-secondary rounded-full px-3 py-1 uppercase">
            {t("qibla.aligned")}
          </Text>
        ) : null}
        <Text className="font-body text-body-md text-on-surface-variant max-w-xs text-center">
          {t("qibla.calibrate")}
        </Text>
      </View>
    </View>
  );
}
