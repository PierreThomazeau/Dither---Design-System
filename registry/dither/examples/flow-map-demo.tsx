"use client";

import * as React from "react";
import { BatteryCharging01Icon, Building03Icon, ElectricPlugsIcon, SolarPanel01Icon, WindTurbineIcon } from "@hugeicons/core-free-icons";

import { FlowMap, FlowNode, FlowPort, type FlowLink } from "@/registry/dither/blocks/flow-map";
import { Icon } from "@/registry/dither/lib/icon";
import { Button } from "@/registry/dither/ui/button";

function Head({ icon, title, detail }: { icon: typeof WindTurbineIcon; title: string; detail: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background-muted"><Icon icon={icon} /></span>
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

export default function FlowMapDemo() {
  const [wind, setWind] = React.useState(false);
  const links: FlowLink[] = [
    { id: "solar", from: "solar", to: "building/solar", volume: 0.95, tone: "highlight", label: "18 kW", description: "Solar roof to the building, 18 kilowatts" },
    wind
      ? { id: "wind", from: "wind", to: "building/wind", volume: 0.5, label: "7 kW", description: "Wind to the building, 7 kilowatts" }
      : { id: "wind", from: "wind", to: "building/wind", blocked: true, tone: "destructive", label: "Turbine stopped", description: "Wind to the building, blocked: the turbine is stopped" },
    { id: "grid", from: "grid", to: "building/grid", volume: wind ? 0 : 0.35, label: wind ? "0 kW" : "5 kW", description: `Public grid to the building, ${wind ? 0 : 5} kilowatts` },
    { id: "battery", from: "building", to: "battery", volume: wind ? 0.3 : 0.05, label: wind ? "4 kW" : "1 kW", description: `Building to the battery, ${wind ? 4 : 1} kilowatts` },
  ];
  return (
    <FlowMap links={links} label="Energy of the building" height={390} minWidth={680}>
      <FlowNode id="solar" x={0} y={12} label="Solar roof, source" className="w-44"><Head icon={SolarPanel01Icon} title="Solar roof" detail="Full sun" /></FlowNode>
      <FlowNode id="wind" x={0} y={122} label="Wind, source" className="w-44">
        <Head icon={WindTurbineIcon} title="Wind" detail={wind ? "Turning" : "Stopped"} />
        <Button size="sm" variant="outline" className="mt-3 w-full" onClick={() => setWind((w) => !w)}>{wind ? "Stop" : "Start the turbine"}</Button>
      </FlowNode>
      <FlowNode id="grid" x={0} y={290} label="Public grid, source" className="w-44"><Head icon={ElectricPlugsIcon} title="Public grid" detail={wind ? "Not needed" : "Fills the gap"} /></FlowNode>
      <FlowNode id="building" x={0.56} y={70} label="Building" className="w-48">
        <Head icon={Building03Icon} title="Building" detail="Uses 21–23 kW" />
        <div className="mt-3 flex flex-col gap-1">
          <FlowPort id="solar" className="bg-background-muted">Solar</FlowPort>
          <FlowPort id="wind" className="bg-background-muted">Wind</FlowPort>
          <FlowPort id="grid" className="bg-background-muted">Grid</FlowPort>
        </div>
      </FlowNode>
      <FlowNode id="battery" x={1} y={280} label="Battery, output" className="w-36"><Head icon={BatteryCharging01Icon} title="Battery" detail={wind ? "Charging" : "Trickle"} /></FlowNode>
    </FlowMap>
  );
}
