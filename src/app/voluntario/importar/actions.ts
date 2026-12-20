"use server";

import { requireVolunteer } from "@/lib/auth";
import { importCatalog, type ImportSummary } from "@/lib/import-catalog";
import { parseCatalog, type ImportRow } from "@/lib/importer";

export type ImportState = {
  done?: boolean;
  dryRun?: boolean;
  errors?: string[];
  summary?: ImportSummary;
  preview?: ImportRow[];
  total?: number;
};

const MAX_BYTES = 5 * 1024 * 1024;

export async function importAction(_prev: ImportState, form: FormData): Promise<ImportState> {
  await requireVolunteer();
  const dryRun = form.get("mode") !== "importar";
  const text = String(form.get("text") ?? "");
  if (text.length > MAX_BYTES) return { errors: ["Planilha grande demais (máximo 5 MB)."] };
  if (!text.trim()) return { errors: ["Envie um arquivo CSV ou cole as linhas da planilha."] };

  const { rows, errors } = parseCatalog(text);
  if (!rows.length) return { errors: errors.length ? errors : ["Nenhum livro encontrado na planilha."] };
  // Com erros, só simulamos: assim nada entra pela metade.
  const effectiveDryRun = dryRun || errors.length > 0;
  const summary = await importCatalog(rows, effectiveDryRun);
  return {
    done: !effectiveDryRun,
    dryRun: effectiveDryRun,
    errors,
    summary,
    preview: rows.slice(0, 8),
    total: rows.length,
  };
}
