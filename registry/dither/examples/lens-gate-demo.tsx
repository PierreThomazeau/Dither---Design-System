import { LensGate } from "@/registry/dither/blocks/lens-gate";
import { Button } from "@/registry/dither/ui/button";
import { Field, FieldControl, FieldLabel } from "@/registry/dither/ui/field";
import { Input } from "@/registry/dither/ui/input";

export default function LensGateDemo() {
  return (
    <LensGate brand="Lumen" className="h-[600px] w-full rounded-field">
      <form className="flex w-full max-w-sm flex-col gap-5 rounded-surface border bg-surface p-6 shadow-xs">
        <p className="text-2xl font-semibold tracking-tight">Sign in to Lumen</p>
        <Field>
          <FieldLabel>Work email</FieldLabel>
          <FieldControl>
            <Input type="email" placeholder="you@company.com" autoComplete="email" />
          </FieldControl>
        </Field>
        <Button type="button" size="lg">
          Continue
        </Button>
      </form>
    </LensGate>
  );
}
