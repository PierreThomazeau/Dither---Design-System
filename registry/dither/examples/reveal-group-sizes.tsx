import { Calendar03Icon, ChartLineData01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/dither/lib/icon";
import { RevealGroup } from "@/registry/dither/ui/reveal-group";

const items = [
  { id: "reports", label: "Reports", icon: <Icon icon={ChartLineData01Icon} /> },
  { id: "planning", label: "Planning", icon: <Icon icon={Calendar03Icon} /> },
  { id: "team", label: "Team", icon: <Icon icon={UserGroupIcon} /> },
];

export default function RevealGroupSizes() {
  return (
    <div className="flex flex-col items-center gap-3">
      {(["xs", "sm", "default", "lg"] as const).map((size) => (
        <RevealGroup key={size} size={size} items={items} defaultOpen="planning" aria-label={`${size} group`} />
      ))}
    </div>
  );
}
