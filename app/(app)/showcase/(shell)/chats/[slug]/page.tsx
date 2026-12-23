import type { Metadata } from "next";

import { ChatView, type ChatSlug } from "@/components/showcase/views/chat-view";

const titles: Record<ChatSlug, string> = { "checkout-research": "Checkout research", "hiring-brief": "Draft hiring brief" };
type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(titles).map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${titles[(await params).slug as ChatSlug]} · Showcase` };
}

export default async function ChatPage({ params }: Props) {
  return <ChatView slug={(await params).slug as ChatSlug} />;
}
