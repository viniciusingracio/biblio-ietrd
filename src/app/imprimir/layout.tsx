import type { Metadata } from "next";
import { requireVolunteer } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Impressão", robots: { index: false } };

export default async function PrintLayout({ children }: LayoutProps<"/imprimir">) {
  await requireVolunteer();
  return <div className="bg-stone-200 print:bg-white">{children}</div>;
}
