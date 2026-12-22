import { Copy01Icon, Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";

import { GrainImage } from "@/registry/dither/lib/grain-image";
import { Icon } from "@/registry/dither/lib/icon";
import { Button } from "@/registry/dither/ui/button";

/** The three materials on one image: solid rests, frost floats, dither prints the picture. */
export default function MaterialsDemo() {
  return (
    <div className="relative isolate grid w-full max-w-lg gap-4 overflow-hidden rounded-surface p-6 sm:grid-cols-2">
      <GrainImage src="/nature/leaves.webp" alt="" palette="moss" zoom={2.2} focus={[0.8, 0.6]} className="absolute inset-0 -z-10" />
      <div className="flex flex-col gap-3 rounded-field border bg-surface p-4 text-sm">
        <span className="font-medium">Solid</span>
        <span className="text-muted-foreground">Cards, fields, dialogs and the main action.</span>
        <Button size="sm">Save</Button>
      </div>
      <div className="frost flex flex-col gap-3 rounded-field border p-4 text-sm">
        <span className="font-medium">Frost</span>
        <span className="text-muted-foreground">Menus, popovers and toasts, just above the page.</span>
        <div className="flex gap-1.5">
          <Button variant="frost" size="icon-sm" aria-label="Edit"><Icon icon={PencilEdit02Icon} /></Button>
          <Button variant="frost" size="icon-sm" aria-label="Duplicate"><Icon icon={Copy01Icon} /></Button>
          <Button variant="frost" size="icon-sm" aria-label="Delete"><Icon icon={Delete02Icon} /></Button>
        </div>
      </div>
    </div>
  );
}
