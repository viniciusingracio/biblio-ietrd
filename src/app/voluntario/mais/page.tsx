import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { logoutAction } from "@/app/voluntario/actions";

const LINKS = [
  { href: "/voluntario/leitores", label: "Leitores", desc: "Cadastro, carteirinha e histórico" },
  { href: "/voluntario/emprestimos", label: "Empréstimos em aberto", desc: "Quem está com qual livro" },
  { href: "/voluntario/consultar", label: "Consultar QR", desc: "Ler um livro ou carteirinha e abrir a ficha" },
  { href: "/voluntario/assuntos", label: "Assuntos", desc: "Grupos da numeração e localização na estante" },
  { href: "/voluntario/etiquetas", label: "Etiquetas QR", desc: "Imprimir folhas de etiquetas para os livros" },
  { href: "/voluntario/carteirinhas", label: "Carteirinhas", desc: "Imprimir carteirinhas dos leitores" },
  { href: "/voluntario/importar", label: "Importar planilha", desc: "Trazer o acervo de uma planilha" },
  { href: "/voluntario/ajustes", label: "Ajustes", desc: "PIN, prazos, mensagens e apelido do celular" },
];

export default function MorePage() {
  return (
    <div className="space-y-4">
      <PageTitle>Mais</PageTitle>
      <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="block px-4 py-3 text-stone-900 no-underline hover:bg-stone-50">
              <p className="font-semibold">{l.label}</p>
              <p className="text-sm text-stone-500">{l.desc}</p>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/" className="btn-secondary w-full">
        Ver catálogo público
      </Link>
      <form action={logoutAction}>
        <button className="btn-danger w-full">Desconectar este celular</button>
      </form>
    </div>
  );
}
