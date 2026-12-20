import type { Metadata } from "next";
import Link from "next/link";
import { requireVolunteer } from "@/lib/auth";
import { NavBar } from "./nav";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Voluntário", robots: { index: false } };

export default async function VolunteerLayout({ children }: LayoutProps<"/voluntario">) {
  const v = await requireVolunteer();
  return (
    <>
      <header className="bg-brand-800 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/voluntario" className="font-bold text-white no-underline">
            Biblioteca · Voluntário
          </Link>
          <Link href="/voluntario/ajustes" className="truncate text-sm text-brand-100 no-underline">
            {v.device}
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-28">{children}</main>
      <NavBar />
    </>
  );
}
