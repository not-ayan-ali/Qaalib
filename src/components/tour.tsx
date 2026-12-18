import { type ComponentRef, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, Dimensions, Modal, Pressable, Text, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";

import { colors, tactile, TextButton } from "@/components/ui";
import { useStore } from "@/lib/store";

/** In order. Each id is a tourTarget() on Today or the tab bar; text lives in tour.<id>. */
const STEPS = ["menu", "prayers", "shortcuts", "reflect", "ummah", "ask", "tools"] as const;
type StepId = (typeof STEPS)[number];

type Target = ComponentRef<typeof View>;
const targets = new Map<StepId, Target>();
/** Ref for an element the tour points at. */
export const tourTarget = (id: StepId) => (node: Target | null) => {
  if (node) targets.set(id, node);
  else targets.delete(id);
};

type Box = { x: number; y: number; w: number; h: number };
const PAD = 6;
const GAP = 88; // room for the arrow between the card and the highlight

const measure = (id: StepId) =>
  new Promise<Box | null>((resolve) => {
    const node = targets.get(id);
    if (!node) return resolve(null);
    node.measureInWindow((x, y, w, h) => resolve(w > 0 ? { x, y, w, h } : null));
  });

/**
 * A short first-run tour of Today and the tabs: dims the app, cuts a lit hole around one button and
 * points at it with a dotted curved arrow. Static SVG per step and one native-driver fade, so it stays
 * smooth on low-end phones.
 */
export function Tour() {
  const { t } = useTranslation();
  // The modal covers the whole screen (under the status and navigation bars), so size to the screen.
  const { width: W, height: H } = Dimensions.get("screen");
  const [step, setStep] = useState(0);
  // The step on screen and where its target is, set together so text and highlight never mismatch.
  const [shown, setShown] = useState<{ step: number; box: Box } | null>(null);
  const [fade] = useState(() => new Animated.Value(0));
  const finish = () => useStore.getState().set({ tourDone: true });

  useEffect(() => {
    let live = true;
    fade.setValue(0);
    // Wait for Today to finish laying out (and the onboarding transition) before the first step.
    const timer = setTimeout(
      async () => {
        const found = await measure(STEPS[step]);
        if (!live) return;
        if (!found) return step < STEPS.length - 1 ? setStep(step + 1) : finish();
        setShown({ step, box: found });
        Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
      },
      step === 0 ? 600 : 0,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!shown) return null;
  const { box } = shown;
  const id = STEPS[shown.step];
  const last = shown.step === STEPS.length - 1;
  const hole = { x: box.x - PAD, y: box.y - PAD, w: box.w + PAD * 2, h: box.h + PAD * 2 };
  const below = hole.y + hole.h / 2 < H / 2; // card under the highlight when it sits in the top half

  // Dotted S-curve from the card to the highlight, starting off to one side so it visibly bends.
  const ex = hole.x + hole.w / 2;
  const ey = below ? hole.y + hole.h + 8 : hole.y - 8;
  const sx = Math.min(W - 48, Math.max(48, ex + (ex > W / 2 ? -80 : 80)));
  const sy = below ? hole.y + hole.h + GAP : hole.y - GAP;
  const mid = (sy + ey) / 2;
  const tip = below ? 10 : -10;
  const r = Math.min(14, hole.h / 2);

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent onRequestClose={finish}>
      <Animated.View style={{ flex: 1, opacity: fade }}>
        <Svg width={W} height={H} style={{ position: "absolute" }}>
          <Path
            fillRule="evenodd"
            fill="rgba(10,8,6,0.78)"
            d={`M0 0H${W}V${H}H0Z ${roundRect(hole, r)}`}
          />
          <Rect
            x={hole.x}
            y={hole.y}
            width={hole.w}
            height={hole.h}
            rx={r}
            fill="none"
            stroke={colors.primaryContainer}
            strokeWidth={1.5}
          />
          <Path
            d={`M${sx} ${sy} C${sx} ${mid} ${ex} ${mid} ${ex} ${ey}`}
            fill="none"
            stroke={colors.primaryContainer}
            strokeWidth={2}
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          <Path
            d={`M${ex - 7} ${ey + tip} L${ex} ${ey} L${ex + 7} ${ey + tip}`}
            fill="none"
            stroke={colors.primaryContainer}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>

        <View
          accessibilityViewIsModal
          accessibilityLiveRegion="polite"
          className="bg-surface-container-high absolute inset-x-6 gap-3 rounded-lg p-5"
          style={[tactile, below ? { top: sy } : { bottom: H - sy }]}
        >
          <Text className="font-label text-label-caps text-on-surface-variant uppercase">
            {t("tour.count", { n: shown.step + 1, total: STEPS.length })}
          </Text>
          <Text className="font-headline text-on-surface text-[20px] leading-7">
            {t(`tour.${id}.title`)}
          </Text>
          <Text className="font-body text-body-md text-on-surface-variant">
            {t(`tour.${id}.body`)}
          </Text>
          <View className="flex-row items-center justify-between pt-1">
            {last ? <View /> : <TextButton label={t("tour.skip")} onPress={finish} />}
            <Pressable
              accessibilityRole="button"
              onPress={() => (last ? finish() : setStep(shown.step + 1))}
              className="bg-primary-container active:bg-primary-fixed-dim min-h-11 items-center justify-center rounded-full px-6 py-2"
            >
              <Text className="font-label text-body-md text-on-primary">
                {last ? t("tour.done") : t("tour.next")}
              </Text>
            </Pressable>
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
}

function roundRect({ x, y, w, h }: Box, r: number) {
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}
