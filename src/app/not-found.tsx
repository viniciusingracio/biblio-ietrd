import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <p className="text-stone-600">O livro ou a página que você procura não existe.</p>
      <Link href="/" className="btn-primary">
        Ir para o catálogo
      </Link>
    </main>
  );
}
