import { ComingSoon } from "@/components/coming-soon";
import { OnlineOnly } from "@/components/system-state";

export default function Ummah() {
  return (
    <OnlineOnly>
      <ComingSoon title="tabs.ummah" />
    </OnlineOnly>
  );
}
