"use client";

import * as React from "react";
import { useTheme } from "next-themes";

import { UsageMeter } from "@/registry/dither/blocks/usage-meter";
import { Disintegrate } from "@/registry/dither/lib/disintegrate";
import { Avatar, AvatarFallback } from "@/registry/dither/ui/avatar";
import { Badge } from "@/registry/dither/ui/badge";
import { Button } from "@/registry/dither/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/dither/ui/dialog";
import { Field, FieldControl, FieldLabel } from "@/registry/dither/ui/field";
import { Input } from "@/registry/dither/ui/input";
import { Label } from "@/registry/dither/ui/label";
import { RadioGroup, RadioGroupItem } from "@/registry/dither/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/dither/ui/select";
import { Switch } from "@/registry/dither/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/dither/ui/tabs";
import { Textarea } from "@/registry/dither/ui/textarea";
import { toast } from "@/registry/dither/ui/toast";

import { PageHeader } from "../page-header";
import { PageLink } from "../page-transition";
import { ApiKeys, BrandAssets, SaveButton } from "../settings-moments";
import { initialsOf } from "../store";

function Row({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-4 py-6 first:pt-0 @4xl:grid-cols-[220px_1fr]">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex max-w-xl min-w-0 flex-col gap-4">{children}</div>
    </div>
  );
}

function TextField({ label, className, ...props }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <FieldControl><Input className={className} {...props} /></FieldControl>
    </Field>
  );
}

function Choose({ label, options, defaultValue, hideLabel, ...props }: { label: string; options: string[]; hideLabel?: boolean } & Omit<React.ComponentProps<typeof Select>, "children">) {
  return (
    <div className="grid gap-2">
      {hideLabel ? null : <Label>{label}</Label>}
      <Select defaultValue={defaultValue ?? options[0]} {...props}>
        <SelectTrigger className="w-full" size={hideLabel ? "sm" : undefined} aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>{options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

const noop = () => () => {};

function ThemeChoice() {
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(noop, () => true, () => false);
  return (
    <RadioGroup value={mounted ? theme : "system"} onValueChange={setTheme} aria-label="Theme" className="grid gap-2 sm:grid-cols-3">
      <RadioGroupItem variant="box" value="light" label="Light" />
      <RadioGroupItem variant="box" value="dark" label="Dark" />
      <RadioGroupItem variant="box" value="system" label="System" />
    </RadioGroup>
  );
}

type Member = { name: string; email: string; role: string; gone?: boolean; back?: boolean; invited?: boolean };
const MEMBERS: Member[] = [
  { name: "Claire Martin", email: "claire@northwind.example", role: "Owner" },
  { name: "Inès Moreau", email: "ines@northwind.example", role: "Admin" },
  { name: "Hugo Lambert", email: "hugo@northwind.example", role: "Admin" },
  { name: "Léa Dubois", email: "lea@northwind.example", role: "Member" },
  { name: "Malik Benali", email: "malik@northwind.example", role: "Member" },
];

function Members() {
  const [members, setMembers] = React.useState(MEMBERS);
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string>();
  const patch = (who: string, p: Partial<Member>) => setMembers((l) => l.map((m) => (m.email === who ? { ...m, ...p } : m)));
  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError("Enter an email address.");
    if (members.some((m) => m.email === address && !m.gone)) return setError("Already in the workspace.");
    setMembers((l) => [...l.filter((m) => m.email !== address), { name: address.split("@")[0], email: address, role: "Member", invited: true }]);
    setEmail("");
    setError(undefined);
    toast.success(`Invitation sent to ${address}`);
  };
  return (
    <>
      <form onSubmit={invite}>
        <Field error={error}>
          <FieldLabel>Invite by email</FieldLabel>
          <div className="flex gap-2">
            <FieldControl><Input value={email} onChange={(e) => { setEmail(e.target.value); setError(undefined); }} placeholder="name@company.com" /></FieldControl>
            <Button type="submit">Invite</Button>
          </div>
        </Field>
      </form>
      <div className="flex flex-col">
        {members.map((m) => (
          <Disintegrate key={m.email} gone={m.gone} reassemble={m.back}>
            <div className="flex items-center gap-3 border-b py-3">
              <Avatar size="sm"><AvatarFallback>{initialsOf(m.name)}</AvatarFallback></Avatar>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-2 text-sm font-medium"><span className="truncate">{m.name}</span>{m.invited ? <Badge variant="outline">Invited</Badge> : null}</span>
                <span className="truncate text-xs text-muted-foreground">{m.email}</span>
              </span>
              {m.role === "Owner" ? (
                <Badge variant="secondary">Owner</Badge>
              ) : (
                <>
                  <div className="w-28"><Choose hideLabel label={`Role of ${m.name}`} options={["Admin", "Member", "Guest"]} value={m.role} onValueChange={(role) => patch(m.email, { role })} /></div>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove ${m.name}`}
                    onClick={() => {
                      patch(m.email, { gone: true, back: false });
                      toast.undo(`Removed ${m.name}`, { onUndo: () => patch(m.email, { gone: false, back: true }) });
                    }}
                  >
                    Remove
                  </Button>
                </>
              )}
            </div>
          </Disintegrate>
        ))}
      </div>
    </>
  );
}

const SESSIONS = [
  { id: "s1", device: "MacBook Pro · Chrome", place: "Paris", when: "This device" },
  { id: "s2", device: "iPhone · Safari", place: "Paris", when: "2 h ago" },
  { id: "s3", device: "Windows · Edge", place: "Lyon", when: "Nov 12" },
];

function Sessions() {
  const [gone, setGone] = React.useState<string[]>([]);
  return (
    <div className="flex flex-col">
      {SESSIONS.map((s) => (
        <Disintegrate key={s.id} gone={gone.includes(s.id)}>
          <div className="flex items-center gap-3 border-b py-3">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium">{s.device}</span>
              <span className="text-xs text-muted-foreground">{s.place} · {s.when}</span>
            </span>
            {s.id === "s1" ? <Badge variant="positive">Active</Badge> : <Button variant="outline" size="sm" onClick={() => { setGone((l) => [...l, s.id]); toast(`Signed out of ${s.device}`); }}>Sign out</Button>}
          </div>
        </Disintegrate>
      ))}
    </div>
  );
}

function DeleteWorkspace() {
  const [name, setName] = React.useState("");
  return (
    <Dialog onOpenChange={() => setName("")}>
      <DialogTrigger asChild><Button variant="destructive" size="sm">Delete workspace</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Northwind Studio?</DialogTitle>
          <DialogDescription>Projects, reports and members go with it. This can’t be undone.</DialogDescription>
        </DialogHeader>
        <TextField label="Type Northwind to confirm" value={name} onChange={(e) => setName(e.target.value)} />
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Keep it</Button></DialogClose>
          <DialogClose asChild><Button variant="destructive" disabled={name.trim() !== "Northwind"} onClick={() => toast("This is a demo: nothing was deleted")}>Delete workspace</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const TABS = ["Workspace", "Profile", "Members", "Notifications", "Billing", "API keys", "Security"];

export function SettingsView() {
  const [tab, setTab] = React.useState("Workspace");
  // Discard puts every field back to its first value.
  const [version, setVersion] = React.useState(0);
  const [narrow, setNarrow] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const observer = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < 720));
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="flex flex-col gap-6 p-5 md:p-6">
      <PageHeader
        title="Settings"
        actions={
          <>
            <Button variant="ghost" onClick={() => { setVersion((v) => v + 1); toast("Changes discarded"); }}>Discard</Button>
            <SaveButton />
          </>
        }
      />
      <Tabs value={tab} onValueChange={setTab} orientation={narrow ? "horizontal" : "vertical"} className={narrow ? "min-w-0 gap-6" : "gap-8"}>
        <div className={narrow ? "-mx-5 overflow-x-auto px-5" : "w-44 shrink-0"}>
          <TabsList variant="line" className={narrow ? undefined : "w-full"}>
            {TABS.map((t) => <TabsTrigger key={t} value={t}>{t}</TabsTrigger>)}
          </TabsList>
        </div>
        <div key={version} className="min-w-0 flex-1">
          <TabsContent value="Workspace" className="flex flex-col divide-y">
            <Row title="Workspace" description="Name and address of Northwind Studio.">
              <TextField label="Workspace name" defaultValue="Northwind Studio" />
              <TextField label="Workspace URL" defaultValue="northwind" className="font-mono" />
              <Field>
                <FieldLabel>About</FieldLabel>
                <FieldControl><Textarea defaultValue="Product studio building tools for finance teams." /></FieldControl>
              </Field>
            </Row>
            <Row title="Brand assets" description="Logos and files your team and clients see."><BrandAssets /></Row>
            <Row title="Preferences" description="Defaults for every member.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Choose label="Language" options={["English", "Français", "Deutsch"]} />
                <Choose label="Week starts on" options={["Monday", "Sunday"]} />
              </div>
            </Row>
            <Row title="Danger zone" description="Think twice.">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-field border border-destructive/30 bg-destructive/5 p-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">Delete workspace</span>
                  <span className="text-sm text-muted-foreground">Projects, reports and members are removed.</span>
                </div>
                <DeleteWorkspace />
              </div>
            </Row>
          </TabsContent>
          <TabsContent value="Profile" className="flex flex-col divide-y">
            <Row title="You" description="How others see you.">
              <div className="flex items-center gap-4">
                <Avatar size="lg"><AvatarFallback>CM</AvatarFallback></Avatar>
                <span className="flex flex-col"><span className="text-sm font-medium">Claire Martin</span><span className="text-sm text-muted-foreground">Head of Delivery</span></span>
              </div>
              <TextField label="Name" defaultValue="Claire Martin" />
              <TextField label="Role" defaultValue="Head of Delivery" />
              <TextField label="Email" type="email" defaultValue="claire@northwind.example" />
            </Row>
            <Row title="Theme" description="Applies to this browser."><ThemeChoice /></Row>
          </TabsContent>
          <TabsContent value="Members"><Row title="Members" description="Who can open the workspace, and what they can do."><Members /></Row></TabsContent>
          <TabsContent value="Notifications" className="flex flex-col divide-y">
            <Row title="Email" description="What we write to you about.">
              <Switch variant="box" placement="end" label="Weekly digest" description="Delivery and revenue, every Monday." defaultChecked />
              <Switch variant="box" placement="end" label="Mentions" description="When someone names you in a task or a comment." defaultChecked />
              <Switch variant="box" placement="end" label="Product updates" description="What is new, once a month." />
            </Row>
            <Row title="In the app" description="What the bell shows.">
              <Switch variant="box" placement="end" label="Approvals" description="Expenses waiting for you." defaultChecked />
              <Switch variant="box" placement="end" label="Agents" description="When an agent finishes or needs you." defaultChecked />
            </Row>
          </TabsContent>
          <TabsContent value="Billing" className="flex flex-col divide-y">
            <Row title="Plan" description="Team plan, renews on December 1.">
              <UsageMeter label="Seats" max={25} segments={[{ label: "Members", value: 21 }, { label: "Invited", value: 2 }]} caption="2 seats left" />
              <UsageMeter label="API calls" max={10000} segments={[{ label: "Production", value: 7600 }, { label: "Staging", value: 1100 }]} status="warning" caption="87% used · resets Dec 1" />
              <Button asChild className="self-start"><PageLink href="/showcase/upgrade">Change plan</PageLink></Button>
            </Row>
            <Row title="Past payments" description="Receipts of the last months.">
              <ul className="flex flex-col">
                {["November 2026", "October 2026", "September 2026"].map((m) => (
                  <li key={m} className="flex items-center justify-between gap-3 border-b py-2.5 text-sm">
                    <span>{m}</span>
                    <span className="flex items-center gap-3"><span className="font-mono text-xs tabular">€252.00</span><Badge variant="secondary">Paid</Badge></span>
                  </li>
                ))}
              </ul>
            </Row>
          </TabsContent>
          <TabsContent value="API keys"><Row title="API keys" description="Revoking takes effect at once; you can undo for a few seconds."><ApiKeys /></Row></TabsContent>
          <TabsContent value="Security" className="flex flex-col divide-y">
            <Row title="Sign-in" description="Rules for every member.">
              <Switch variant="box" placement="end" label="Two-step verification" description="A code by email after the password." defaultChecked />
              <Switch variant="box" placement="end" label="Company account only" description="Members sign in with their company account." />
              <Choose label="Sign out after" options={["30 days", "7 days", "1 day"]} />
            </Row>
            <Row title="Open sessions" description="Where you are signed in."><Sessions /></Row>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
