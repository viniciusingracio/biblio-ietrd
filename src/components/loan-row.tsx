import Link from "next/link";
import { renewAction } from "@/app/voluntario/actions";
import { dueLabel, formatDateTime, todayLocal } from "@/lib/dates";
import { readerCode } from "@/lib/text";

export type LoanRowData = {
  id: number;
  dueDate: Date;
  renewals: number;
  lastRemindedAt: Date | null;
  reader: { id: number; name: string; phone: string | null; cardNumber: number };
  copy: { code: string; title: { id: number; title: string } };
};

export function LoanRow({
  loan,
  back,
  showReader = true,
  maxRenewals,
}: {
  loan: LoanRowData;
  back: string;
  showReader?: boolean;
  maxRenewals: number;
}) {
  const today = todayLocal();
  const overdue = loan.dueDate < today;
  return (
    <li className="px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/voluntario/exemplar/${loan.copy.code}`} className="font-semibold text-stone-900 no-underline">
            {loan.copy.title.title}
          </Link>
          <p className="text-sm text-stone-600">
            <span className="font-mono">{loan.copy.code}</span>
            {showReader && (
              <>
                {" · "}
                <Link href={`/voluntario/leitores/${loan.reader.id}`}>{loan.reader.name}</Link>{" "}
                <span className="text-stone-400">({readerCode(loan.reader.cardNumber)})</span>
              </>
            )}
          </p>
          <p className={`text-sm font-medium ${overdue ? "text-red-700" : "text-stone-700"}`}>
            {dueLabel(loan.dueDate, today)}
            {loan.renewals > 0 && <span className="font-normal text-stone-500"> · renovado {loan.renewals}×</span>}
          </p>
          {loan.lastRemindedAt && (
            <p className="text-xs text-stone-500">Lembrado em {formatDateTime(loan.lastRemindedAt)}</p>
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {loan.reader.phone ? (
          <a href={`/voluntario/lembrar/${loan.id}`} target="_blank" rel="noopener" className="btn-whatsapp btn-sm">
            Lembrar no WhatsApp
          </a>
        ) : (
          <span className="text-xs text-stone-500">Leitor sem WhatsApp cadastrado</span>
        )}
        {loan.renewals < maxRenewals && (
          <form action={renewAction}>
            <input type="hidden" name="loanId" value={loan.id} />
            <input type="hidden" name="back" value={back} />
            <button type="submit" className="btn-secondary btn-sm">
              Renovar
            </button>
          </form>
        )}
      </div>
    </li>
  );
}
