import { db } from "@/lib/db";
import { addDays, todayLocal } from "@/lib/dates";
import { getLibrarySettings } from "@/lib/settings";
import type { CopyStatus, Prisma } from "@/generated/prisma/client";

/** Erro de regra da biblioteca, com mensagem para mostrar ao voluntário. */
export class CirculationError extends Error {}

type Tx = Prisma.TransactionClient;

/** Passa um exemplar que acabou de ficar livre para a próxima reserva do título, se houver. */
async function holdForNextReservation(tx: Tx, copyId: number, titleId: number) {
  const next = await tx.reservation.findFirst({
    where: { titleId, status: "WAITING" },
    orderBy: { createdAt: "asc" },
    include: { reader: true },
  });
  if (!next) {
    await tx.copy.update({ where: { id: copyId }, data: { status: "AVAILABLE" } });
    return null;
  }
  await tx.copy.update({ where: { id: copyId }, data: { status: "RESERVED" } });
  return tx.reservation.update({
    where: { id: next.id },
    data: { status: "READY", copyId, readyAt: new Date() },
    include: { reader: true },
  });
}

export async function readerOverdueCount(readerId: number, today = todayLocal()) {
  return db.loan.count({ where: { readerId, returnedAt: null, dueDate: { lt: today } } });
}

export async function lendCopy(params: { code: string; readerId: number; by: string }) {
  const settings = await getLibrarySettings();
  const today = todayLocal();
  return db.$transaction(async (tx) => {
    const copy = await tx.copy.findUnique({ where: { code: params.code }, include: { title: true } });
    if (!copy) throw new CirculationError(`Exemplar ${params.code} não encontrado.`);
    const reader = await tx.reader.findUnique({ where: { id: params.readerId } });
    if (!reader || !reader.active) throw new CirculationError("Leitor não encontrado ou inativo.");

    if (copy.status === "LOANED") {
      throw new CirculationError(`O exemplar ${copy.code} já está emprestado. Registre a devolução antes.`);
    }
    if (copy.status === "REPAIR" || copy.status === "LOST") {
      throw new CirculationError(
        `O exemplar ${copy.code} está marcado como ${copy.status === "REPAIR" ? "em reparo" : "extraviado"}.`,
      );
    }
    if (copy.status === "RESERVED") {
      const hold = await tx.reservation.findFirst({
        where: { copyId: copy.id, status: "READY" },
        include: { reader: true },
      });
      if (hold && hold.readerId !== reader.id) {
        throw new CirculationError(
          `O exemplar ${copy.code} está separado para ${hold.reader.name}. Cancele essa reserva para emprestar a outra pessoa.`,
        );
      }
    }

    const loan = await tx.loan.create({
      data: {
        copyId: copy.id,
        readerId: reader.id,
        dueDate: addDays(today, settings.loanDays),
        createdBy: params.by,
      },
      include: { copy: { include: { title: true } }, reader: true },
    });
    await tx.copy.update({ where: { id: copy.id }, data: { status: "LOANED" } });
    await tx.reservation.updateMany({
      where: { titleId: copy.titleId, readerId: reader.id, status: { in: ["WAITING", "READY"] } },
      data: { status: "FULFILLED", closedAt: new Date() },
    });
    return loan;
  });
}

export async function returnCopy(params: { code: string; by: string }) {
  return db.$transaction(async (tx) => {
    const copy = await tx.copy.findUnique({ where: { code: params.code }, include: { title: true } });
    if (!copy) throw new CirculationError(`Exemplar ${params.code} não encontrado.`);
    const loan = await tx.loan.findFirst({
      where: { copyId: copy.id, returnedAt: null },
      include: { reader: true },
    });
    if (!loan) throw new CirculationError(`O exemplar ${copy.code} não está emprestado.`);
    const returned = await tx.loan.update({
      where: { id: loan.id },
      data: { returnedAt: new Date(), returnedBy: params.by },
      include: { reader: true },
    });
    const reservation = await holdForNextReservation(tx, copy.id, copy.titleId);
    return { loan: returned, copy, reservation };
  });
}

export async function renewLoan(params: { loanId: number }) {
  const settings = await getLibrarySettings();
  const today = todayLocal();
  return db.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({
      where: { id: params.loanId },
      include: { copy: { include: { title: true } }, reader: true },
    });
    if (!loan || loan.returnedAt) throw new CirculationError("Este empréstimo já foi encerrado.");
    if (loan.renewals >= settings.maxRenewals) {
      throw new CirculationError(
        `Limite de ${settings.maxRenewals} renovação(ões) atingido. Peça a devolução ou ajuste o limite em Ajustes.`,
      );
    }
    const waiting = await tx.reservation.count({ where: { titleId: loan.copy.titleId, status: "WAITING" } });
    if (waiting > 0) {
      throw new CirculationError("Não dá para renovar: outro leitor está esperando por este título.");
    }
    const base = loan.dueDate > today ? loan.dueDate : today;
    return tx.loan.update({
      where: { id: loan.id },
      data: { dueDate: addDays(base, settings.loanDays), renewals: { increment: 1 } },
      include: { copy: { include: { title: true } }, reader: true },
    });
  });
}

export async function reserveTitle(params: { titleId: number; readerId: number; by: string }) {
  const existing = await db.reservation.findFirst({
    where: { titleId: params.titleId, readerId: params.readerId, status: { in: ["WAITING", "READY"] } },
  });
  if (existing) throw new CirculationError("Este leitor já tem uma reserva ativa para este título.");
  const active = await db.loan.findFirst({
    where: { readerId: params.readerId, returnedAt: null, copy: { titleId: params.titleId } },
  });
  if (active) throw new CirculationError("Este leitor já está com um exemplar deste título.");
  return db.reservation.create({
    data: { titleId: params.titleId, readerId: params.readerId, createdBy: params.by },
  });
}

export async function cancelReservation(reservationId: number) {
  return db.$transaction(async (tx) => {
    const r = await tx.reservation.findUnique({ where: { id: reservationId } });
    if (!r || (r.status !== "WAITING" && r.status !== "READY")) {
      throw new CirculationError("Esta reserva já foi encerrada.");
    }
    await tx.reservation.update({
      where: { id: r.id },
      data: { status: "CANCELLED", closedAt: new Date() },
    });
    if (r.status === "READY" && r.copyId) {
      return holdForNextReservation(tx, r.copyId, r.titleId);
    }
    return null;
  });
}

/** Muda a situação de um exemplar que não está emprestado (reparo, extraviado, disponível). */
export async function setCopyStatus(copyId: number, status: Extract<CopyStatus, "AVAILABLE" | "REPAIR" | "LOST">) {
  return db.$transaction(async (tx) => {
    const copy = await tx.copy.findUniqueOrThrow({ where: { id: copyId } });
    const active = await tx.loan.count({ where: { copyId, returnedAt: null } });
    if (active) throw new CirculationError("Registre a devolução antes de mudar a situação deste exemplar.");
    if (copy.status === "RESERVED") {
      throw new CirculationError("Este exemplar está separado para uma reserva. Cancele a reserva antes.");
    }
    if (status === "AVAILABLE") return holdForNextReservation(tx, copyId, copy.titleId);
    await tx.copy.update({ where: { id: copyId }, data: { status } });
    return null;
  });
}

export async function markReminded(loanId: number) {
  await db.loan.update({ where: { id: loanId }, data: { lastRemindedAt: new Date() } });
}
