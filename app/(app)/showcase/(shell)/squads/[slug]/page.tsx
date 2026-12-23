import type { Metadata } from "next";

import { squadOf, squads, type SquadSlug } from "@/components/showcase/squads";
import { SquadView } from "@/components/showcase/views/squad-view";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => squads.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${squadOf((await params).slug as SquadSlug).name} · Showcase` };
}

export default async function SquadPage({ params }: Props) {
  return <SquadView slug={(await params).slug as SquadSlug} />;
}
