import { Redirect } from "expo-router";

import { useStore } from "@/lib/store";

const STEPS = ["/welcome", "/language", "/keep-time", "/practices"] as const;

/** Sends new users through onboarding (resuming where they left off) and everyone else to Today. */
export default function Index() {
  const step = useStore((s) => s.onboardingStep);
  return <Redirect href={STEPS[step] ?? "/(tabs)"} />;
}
