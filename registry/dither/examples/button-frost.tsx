import { Download04Icon, Link04Icon, Share08Icon } from "@hugeicons/core-free-icons";

import { DitherImage } from "@/registry/dither/lib/dither-image";
import { Icon } from "@/registry/dither/lib/icon";
import { Button } from "@/registry/dither/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/registry/dither/ui/button-group";

/** Over an image: the main action stays solid, the others are frost. */
export default function ButtonFrost() {
  return (
    <div className="relative isolate flex w-full max-w-lg flex-col items-center gap-3 overflow-hidden rounded-surface p-10">
      <DitherImage preset="dusk" className="absolute inset-0 -z-10" />
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button>Save to board</Button>
        <Button variant="frost" size="icon" aria-label="Copy link">
          <Icon icon={Link04Icon} />
        </Button>
        <Button variant="frost" size="icon" aria-label="Share">
          <Icon icon={Share08Icon} />
        </Button>
      </div>
      <ButtonGroup variant="frost">
        <Button variant="ghost">
          <Icon icon={Download04Icon} />
          Download
        </Button>
        <ButtonGroupSeparator />
        <Button variant="ghost">Details</Button>
      </ButtonGroup>
    </div>
  );
}
