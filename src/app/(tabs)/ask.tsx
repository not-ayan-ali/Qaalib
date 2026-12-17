import { ComingSoon } from "@/components/coming-soon";
import { OnlineOnly } from "@/components/system-state";

export default function Ask() {
  return (
    <OnlineOnly>
      <ComingSoon title="tabs.ask" />
    </OnlineOnly>
  );
}
