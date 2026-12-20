import { PageTitle } from "@/components/ui";
import { ReturnFlow } from "./return-flow";

export default function ReturnPage() {
  return (
    <div>
      <PageTitle>Devolver</PageTitle>
      <p className="mb-4 text-stone-600">Leia o QR de cada livro devolvido. Pode ler vários seguidos.</p>
      <ReturnFlow />
    </div>
  );
}
