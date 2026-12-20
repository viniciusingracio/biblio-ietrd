import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { first } from "@/components/ui";
import { getVolunteer } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/entrar">) {
  if (await getVolunteer()) redirect("/voluntario");
  const next = first((await searchParams).next);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
      <h1 className="mb-1 text-2xl font-bold">Área do voluntário</h1>
      <p className="mb-5 text-stone-600">Digite o PIN uma vez. Este celular fica conectado por vários meses.</p>
      <LoginForm next={next} />
      <Link href="/" className="mt-6 text-center text-sm text-stone-500">
        Voltar ao catálogo
      </Link>
    </main>
  );
}
