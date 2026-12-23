"use client";

import * as React from "react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { DitherDevelop } from "@/registry/dither/lib/dither-develop";
import { Icon } from "@/registry/dither/lib/icon";
import { MomentSweep } from "@/registry/dither/lib/moment-sweep";
import { emitMoment } from "@/registry/dither/lib/moments";
import { cn } from "@/registry/dither/lib/utils";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Button } from "@/registry/dither/ui/button";
import { Field, FieldControl, FieldLabel } from "@/registry/dither/ui/field";
import { Input } from "@/registry/dither/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/registry/dither/ui/input-otp";

const WORKSPACES = [
  { name: "Northwind Studio", role: "Head of delivery", initials: "NS" },
  { name: "Lumen Finance", role: "Viewer", initials: "LF" },
];

/** Sign-in: email → one-time code → success (sweep + the workspace list develops). "000000" shows the error.
 * `frost`: one frosted panel, for a card that floats on an image. */
export function SignInView({ frost = false }: { frost?: boolean }) {
  const [step, setStep] = React.useState<"email" | "code" | "verifying" | "done">("email");
  const [email, setEmail] = React.useState("lea@northwind.studio");
  const [error, setError] = React.useState<string>();
  const [code, setCode] = React.useState("");
  const [swept, setSwept] = React.useState(0);

  const verify = (value: string) => {
    setStep("verifying");
    window.setTimeout(() => {
      if (value === "000000") {
        setStep("code");
        setCode("");
        setError("That code has expired. We sent you a new one.");
        emitMoment("error");
        return;
      }
      setError(undefined);
      setStep("done");
      setSwept((n) => n + 1);
      emitMoment("success");
    }, 700);
  };

  return (
    <div className={cn("relative isolate flex w-full max-w-sm flex-col gap-1 overflow-hidden rounded-surface", frost ? "frost border shadow-xl" : "bg-background-muted p-1")}>
      <MomentSweep play={swept} direction="up" duration={1300} />
      <div className={cn("flex flex-col gap-6 p-6", !frost && "rounded-[calc(var(--radius-surface)-4px)] border bg-surface shadow-xs")}>
        {step === "email" ? (
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              setStep("code");
            }}
          >
            <div className="flex flex-col gap-1.5">
              <h1 className="text-2xl font-semibold tracking-tight">Sign in to Northwind</h1>
              <p className="text-sm text-muted-foreground">We&apos;ll email you a 6-digit code. No password needed.</p>
            </div>
            <Field>
              <FieldLabel>Work email</FieldLabel>
              <FieldControl>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </FieldControl>
            </Field>
            <Button type="submit" size="lg">
              Continue
              <Icon icon={ArrowRight01Icon} />
            </Button>
          </form>
        ) : step === "done" ? (
          <DitherDevelop ready duration={1500}>
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <h1 className="text-2xl font-semibold tracking-tight">Welcome back, Léa</h1>
                <p className="text-sm text-muted-foreground">Choose a workspace to continue.</p>
              </div>
              <ul className="flex flex-col gap-2">
                {WORKSPACES.map((w) => (
                  <li key={w.name}>
                    <button type="button" className="flex w-full items-center gap-3 rounded-field border p-3 text-left outline-none hover:bg-hover focus-visible:shadow-focus">
                      <Avatar size="sm">
                        <AvatarFallback className="bg-foreground text-primary-foreground">{w.initials}</AvatarFallback>
                      </Avatar>
                      <span className="flex flex-1 flex-col">
                        <span className="text-sm font-medium">{w.name}</span>
                        <span className="text-xs text-muted-foreground">{w.role}</span>
                      </span>
                      <Icon icon={ArrowRight01Icon} className="text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </DitherDevelop>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
              <p className="text-sm text-muted-foreground">
                Enter the code sent to <span className="font-medium text-foreground">{email}</span>. Try any code; 000000 shows an error.
              </p>
            </div>
            <Field error={error}>
              <FieldLabel>Verification code</FieldLabel>
              <InputOTP
                maxLength={6}
                value={code}
                onChange={setCode}
                onComplete={verify}
                disabled={step === "verifying"}
                aria-label="Verification code"
                autoFocus
              >
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                </InputOTPGroup>
                <InputOTPSeparator />
                <InputOTPGroup>
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
            </Field>
            <div className="flex items-center justify-between text-sm">
              <button type="button" className="text-muted-foreground underline-offset-4 hover:underline" onClick={() => setStep("email")}>
                Use another email
              </button>
              <span className="text-muted-foreground">{step === "verifying" ? "Checking…" : "Resend in 0:42"}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
