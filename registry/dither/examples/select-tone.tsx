"use client";

import * as React from "react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/dither/ui/select";

const themes = [
  { value: "sky", label: "Sky", tone: "var(--chart-1)" },
  { value: "indigo", label: "Indigo", tone: "var(--chart-2)" },
  { value: "orchid", label: "Orchid", tone: "var(--chart-3)" },
  { value: "ember", label: "Ember", tone: "var(--chart-4)" },
  { value: "teal", label: "Teal", tone: "var(--chart-5)" },
];

export default function SelectTone() {
  const [value, setValue] = React.useState("orchid");
  return (
    <Select value={value} onValueChange={setValue}>
      <SelectTrigger aria-label="Theme" className="w-48">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {themes.map((t) => (
          <SelectItem key={t.value} value={t.value} tone={t.tone}>
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: t.tone }} />
            {t.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
