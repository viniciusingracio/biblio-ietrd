import { PageTitle, first } from "@/components/ui";
import { readerSummaryAction } from "../circulation-actions";
import { LendFlow } from "./lend-flow";

export default async function LendPage({ searchParams }: PageProps<"/voluntario/emprestar">) {
  const readerId = Number(first((await searchParams).leitor));
  const initial = Number.isInteger(readerId) && readerId > 0 ? await readerSummaryAction(readerId) : null;
  return (
    <div>
      <PageTitle>Emprestar</PageTitle>
      <LendFlow initialReader={initial} />
    </div>
  );
}
