import Link from "next/link";

export const dynamic = "force-dynamic";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  const name = process.env.LIBRARY_NAME ?? "Biblioteca do IETRD";
  return (
    <>
      <header className="bg-brand-800 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="text-lg font-bold text-white no-underline">
            {name}
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5">{children}</main>
      <footer className="mx-auto w-full max-w-3xl px-4 py-6 text-center text-sm text-stone-500">
        Para reservar um livro, fale com um voluntário da biblioteca.
        <br />
        <Link href="/voluntario" className="text-stone-400">
          Área do voluntário
        </Link>
      </footer>
    </>
  );
}
