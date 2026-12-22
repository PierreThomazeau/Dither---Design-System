"use client";

import * as React from "react";

import { ChartCard, ChartLegend } from "@/registry/dither/charts/chart-kit";
import { ResponseCurve } from "@/registry/dither/charts/response-curve";

const conversions = (x: number) => 11000 * (1 - Math.exp(-x / 7));
const data = Array.from({ length: 26 }, (_, i) => ({ x: i, y: Math.round(conversions(i)) }));

export default function ChartResponseCurve() {
  const [discount, setDiscount] = React.useState(8);
  const gain = Math.round(conversions(discount + 1) - conversions(discount));
  return (
    <ChartCard
      title="Discount response"
      subtitle="Conversions vs. discount level"
      action="Pro plan"
      legend={<ChartLegend items={[{ label: "Response", kind: "line" }, { label: "Current discount", tone: "bg-foreground" }, { label: "Less and less for each extra 1%", kind: "dither" }]} />}
    >
      <ResponseCurve
        data={data}
        saturation={16}
        current={{ x: discount, label: `${discount}% · next 1% brings +${gain}` }}
        onCurrentChange={setDiscount}
        currentLabel="Discount"
        formatX={(n) => `${n}%`}
        formatY={(n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`)}
      />
    </ChartCard>
  );
}
