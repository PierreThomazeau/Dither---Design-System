"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { LogoMark } from "@/components/site/logo";
import { LensGate } from "@/registry/dither/blocks/lens-gate";
import { DitherDevelop } from "@/registry/dither/lib/dither-develop";
import { Icon } from "@/registry/dither/lib/icon";
import { MomentSweep } from "@/registry/dither/lib/moment-sweep";
import { emitMoment } from "@/registry/dither/lib/moments";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Button } from "@/registry/dither/ui/button";
import { Field, FieldControl, FieldLabel } from "@/registry/dither/ui/field";
import { Input } from "@/registry/dither/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/registry/dither/ui/input-otp";

const WORKSPACES = [
  { name: "Northwind Studio", role: "Head of delivery", initials: "NS" },
  { name: "Lumen Finance", role: "Viewer", initials: "LF" },
];

/** Sign-in: email → one-time code → success (sweep + the workspace list develops). "000000" shows the error. */
export function SignInView() {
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
    <div className="relative isolate flex w-full max-w-sm flex-col gap-1 overflow-hidden rounded-surface bg-background-muted p-1">
      <MomentSweep play={swept} direction="up" duration={1300} />
      <div className="flex flex-col gap-6 rounded-[calc(var(--radius-surface)-4px)] border bg-surface p-6 shadow-xs">
        {step === "email" ? (
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              setStep("code");
            }}
          >
            <div className="flex flex-col gap-1.5">
              <h2 className="text-2xl font-semibold tracking-tight">Sign in to Northwind</h2>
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
              <h2 className="text-2xl font-semibold tracking-tight">Welcome back, Léa</h2>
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
              <h2 className="text-2xl font-semibold tracking-tight">Check your email</h2>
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

/** The whole screen: the lens rises from the horizon and becomes the sign-in card. */
export function SignInScreen() {
  const [open, setOpen] = React.useState(false);
  const [run, setRun] = React.useState(0);
  return (
    <div className="relative">
      <LensGate brand="Northwind" image="/nature/anemones.webp" open={open} onOpenChange={setOpen} className="min-h-dvh">
        <SignInView key={run} />
      </LensGate>
      <header className="pointer-events-none absolute inset-x-0 top-0 flex h-16 items-center justify-between px-6 *:pointer-events-auto">
        <Link href="/showcase" className="flex items-center gap-2 rounded-full text-sm font-semibold outline-none focus-visible:shadow-focus">
          <span className="flex size-7 items-center justify-center rounded-full bg-foreground text-background">
            <LogoMark className="size-3.5" />
          </span>
          Northwind Studio
        </Link>
        {open ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setOpen(false);
              setRun((n) => n + 1);
            }}
          >
            Replay opening
          </Button>
        ) : (
          <a
            href="https://unsplash.com/photos/v3TlThJKf3E"
            target="_blank"
            rel="noreferrer"
            className="rounded-full text-xs text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:shadow-focus"
          >
            Photo Eugene Golovesov
          </a>
        )}
      </header>
    </div>
  );
}
