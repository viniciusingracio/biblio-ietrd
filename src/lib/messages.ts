import { daysBetween, formatDay, todayLocal } from "@/lib/dates";
import type { LibrarySettings } from "@/lib/settings";
import { fillTemplate, firstName, whatsappLink } from "@/lib/text";

type LoanLike = {
  dueDate: Date;
  reader: { name: string; phone: string | null };
  copy: { title: { title: string } };
};

export function dueSituation(dueDate: Date, today: Date = todayLocal()): string {
  const diff = daysBetween(today, dueDate);
  if (diff === 0) return "vence hoje";
  if (diff > 0) return `vence em ${formatDay(dueDate)}`;
  return `venceu em ${formatDay(dueDate)}`;
}

/** Link do WhatsApp com o lembrete de devolução já escrito, ou null se o leitor não tem telefone. */
export function reminderLink(loan: LoanLike, settings: LibrarySettings, today: Date = todayLocal()) {
  const text = fillTemplate(settings.reminderTemplate, {
    nome: firstName(loan.reader.name),
    biblioteca: settings.libraryName,
    titulo: loan.copy.title.title,
    situacao: dueSituation(loan.dueDate, today),
    vencimento: formatDay(loan.dueDate),
  });
  return whatsappLink(loan.reader.phone, text);
}

/** Link do WhatsApp avisando que o livro reservado está separado. */
export function reservationReadyLink(
  r: { reader: { name: string; phone: string | null }; title: { title: string } },
  settings: LibrarySettings,
) {
  const text = fillTemplate(settings.reservationTemplate, {
    nome: firstName(r.reader.name),
    biblioteca: settings.libraryName,
    titulo: r.title.title,
  });
  return whatsappLink(r.reader.phone, text);
}
