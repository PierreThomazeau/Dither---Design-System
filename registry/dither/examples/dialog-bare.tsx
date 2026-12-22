"use client";

import { ArrowUpRight01Icon, Bookmark02Icon, Link04Icon } from "@hugeicons/core-free-icons";

import { GrainImage } from "@/registry/dither/lib/grain-image";
import { Icon } from "@/registry/dither/lib/icon";
import { Button } from "@/registry/dither/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/registry/dither/ui/dialog";

/** Image viewer: no panel, the content sits on the frosted page. */
export default function DialogBare() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Open image</Button>
      </DialogTrigger>
      <DialogContent variant="bare" className="sm:flex-row sm:items-center sm:gap-10">
        <GrainImage src="/nature/lilies.webp" alt="Launch poster, first draft" palette="dawn" zoom={2.2} focus={[0.25, 0.5]} className="aspect-[3/4] max-h-[80dvh] w-full rounded-surface sm:w-1/2" />
        <div className="flex flex-col gap-5 sm:w-1/2">
          <div className="flex flex-col gap-2">
            <DialogTitle>Launch poster, first draft</DialogTitle>
            <DialogDescription>Shared by Northwind Studio. The colours are not final, comments are open until Friday.</DialogDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button size="lg">
              <Icon icon={Bookmark02Icon} />
              Save to board
            </Button>
            <Button variant="frost" size="icon-lg" aria-label="Copy link">
              <Icon icon={Link04Icon} />
            </Button>
            <Button variant="frost" size="icon-lg" aria-label="Open original">
              <Icon icon={ArrowUpRight01Icon} />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
