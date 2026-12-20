"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { changePin, logout, renameDevice, requireVolunteer } from "@/lib/auth";
import {
  addCopy,
  ensureCopies,
  nextCardNumber,
  readerSearchText,
  refreshSubjectSearch,
  searchReaders,
  titleSearchText,
  type TitleInput,
} from "@/lib/catalog";
import {
  cancelReservation,
  CirculationError,
  renewLoan,
  reserveTitle,
  setCopyStatus,
} from "@/lib/circulation";
import { db } from "@/lib/db";
import { isValidPin } from "@/lib/pin";
import { setSetting } from "@/lib/settings";
import { normalizePhone, parseScan } from "@/lib/text";

// ---------- utilidades ----------

function str(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}
function optStr(form: FormData, key: string): string | null {
  return str(form, key) || null;
}
function optInt(form: FormData, key: string): number | null {
  const v = str(form, key);
  if (!v) return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : null;
}

/** Volta para `path` com uma mensagem de sucesso ou erro na URL. */
function back(path: string, kind: "msg" | "erro", text: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(text)}`);
}

/** Executa uma regra da biblioteca; se falhar com mensagem conhecida, volta com o erro. */
async function attempt<T>(path: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof CirculationError) back(path, "erro", e.message);
    throw e;
  }
}

function safePath(raw: string, fallback: string) {
  return raw.startsWith("/voluntario") ? raw : fallback;
}

// ---------- acervo ----------

function titleFromForm(form: FormData): TitleInput | string {
  const number = optInt(form, "number");
  const title = str(form, "title");
  if (!number || number <= 0) return "Informe um número válido.";
  if (!title) return "Informe o título.";
  return {
    number,
    title: title.slice(0, 300),
    author: optStr(form, "author")?.slice(0, 200) ?? null,
    subjectId: optInt(form, "subjectId"),
    isbn: optStr(form, "isbn")?.replace(/[^\dXx]/g, "").slice(0, 20) || null,
    location: optStr(form, "location")?.slice(0, 200) ?? null,
    coverUrl: optStr(form, "coverUrl")?.slice(0, 500) ?? null,
    synopsis: optStr(form, "synopsis"),
  };
}

export async function createTitleAction(form: FormData) {
  await requireVolunteer();
  const input = titleFromForm(form);
  if (typeof input === "string") back("/voluntario/acervo/novo", "erro", input);
  if (await db.title.findUnique({ where: { number: input.number } })) {
    back("/voluntario/acervo/novo", "erro", `Já existe um livro com o número ${input.number}.`);
  }
  const copies = Math.min(99, Math.max(1, optInt(form, "copies") ?? 1));
  const created = await db.$transaction(async (tx) => {
    const t = await tx.title.create({ data: { ...input, searchText: await titleSearchText(tx, input) } });
    await ensureCopies(tx, t.id, t.number, copies);
    return t;
  });
  back(`/voluntario/acervo/${created.id}`, "msg", "Livro cadastrado.");
}

export async function updateTitleAction(form: FormData) {
  await requireVolunteer();
  const id = optInt(form, "id")!;
  const path = `/voluntario/acervo/${id}`;
  const input = titleFromForm(form);
  if (typeof input === "string") back(path, "erro", input);
  const current = await db.title.findUniqueOrThrow({ where: { id } });
  if (input.number !== current.number) {
    if (await db.title.findUnique({ where: { number: input.number } })) {
      back(path, "erro", `Já existe um livro com o número ${input.number}.`);
    }
    back(path, "erro", "Mudar o número de um livro mudaria os códigos das etiquetas. Cadastre-o como novo livro.");
  }
  await db.title.update({ where: { id }, data: { ...input, searchText: await titleSearchText(db, input) } });
  back(path, "msg", "Alterações salvas.");
}

export async function deleteTitleAction(form: FormData) {
  await requireVolunteer();
  const id = optInt(form, "id")!;
  const loans = await db.loan.count({ where: { copy: { titleId: id } } });
  if (loans > 0) {
    back(`/voluntario/acervo/${id}`, "erro", "Este livro tem histórico de empréstimos. Marque os exemplares como extraviados em vez de excluir.");
  }
  await db.title.delete({ where: { id } });
  back("/voluntario/acervo", "msg", "Livro excluído.");
}

export async function addCopyAction(form: FormData) {
  await requireVolunteer();
  const id = optInt(form, "titleId")!;
  const copy = await addCopy(id);
  back(`/voluntario/acervo/${id}`, "msg", `Exemplar ${copy.code} criado. Lembre de imprimir a etiqueta.`);
}

export async function setCopyStatusAction(form: FormData) {
  await requireVolunteer();
  const copyId = optInt(form, "copyId")!;
  const status = str(form, "status");
  const path = safePath(str(form, "back"), "/voluntario/acervo");
  if (status !== "AVAILABLE" && status !== "REPAIR" && status !== "LOST") back(path, "erro", "Situação inválida.");
  await attempt(path, () => setCopyStatus(copyId, status));
  back(path, "msg", "Situação do exemplar atualizada.");
}

export async function deleteCopyAction(form: FormData) {
  await requireVolunteer();
  const copyId = optInt(form, "copyId")!;
  const copy = await db.copy.findUniqueOrThrow({ where: { id: copyId }, include: { _count: { select: { loans: true } } } });
  const path = `/voluntario/acervo/${copy.titleId}`;
  if (copy._count.loans > 0) back(path, "erro", "Este exemplar tem histórico de empréstimos. Marque como extraviado.");
  await db.copy.delete({ where: { id: copyId } });
  back(path, "msg", `Exemplar ${copy.code} excluído.`);
}

// ---------- assuntos ----------

export async function saveSubjectAction(form: FormData) {
  await requireVolunteer();
  const id = optInt(form, "id");
  const name = str(form, "name").slice(0, 120);
  if (!name) back("/voluntario/assuntos", "erro", "Informe o nome do assunto.");
  const data = {
    name,
    rangeStart: optInt(form, "rangeStart"),
    rangeEnd: optInt(form, "rangeEnd"),
    location: optStr(form, "location")?.slice(0, 200) ?? null,
  };
  const clash = await db.subject.findUnique({ where: { name } });
  if (clash && clash.id !== id) back("/voluntario/assuntos", "erro", `Já existe o assunto “${name}”.`);
  if (id) {
    await db.subject.update({ where: { id }, data });
    await refreshSubjectSearch(id);
  } else {
    await db.subject.create({ data });
  }
  back("/voluntario/assuntos", "msg", "Assunto salvo.");
}

export async function deleteSubjectAction(form: FormData) {
  await requireVolunteer();
  const id = optInt(form, "id")!;
  await db.subject.delete({ where: { id } });
  back("/voluntario/assuntos", "msg", "Assunto excluído. Os livros dele ficaram sem assunto.");
}

/** Liga os livros cujo número está na faixa do assunto e que ainda não têm assunto. */
export async function applySubjectRangeAction(form: FormData) {
  await requireVolunteer();
  const id = optInt(form, "id")!;
  const s = await db.subject.findUniqueOrThrow({ where: { id } });
  if (s.rangeStart === null || s.rangeEnd === null) back("/voluntario/assuntos", "erro", "Defina a faixa de números primeiro.");
  const r = await db.title.updateMany({
    where: { subjectId: null, number: { gte: s.rangeStart, lte: s.rangeEnd } },
    data: { subjectId: id },
  });
  await refreshSubjectSearch(id);
  back("/voluntario/assuntos", "msg", `${r.count} livro(s) ligados a “${s.name}”.`);
}

// ---------- leitores ----------

function readerFromForm(form: FormData) {
  const name = str(form, "name").slice(0, 150);
  const phoneRaw = optStr(form, "phone");
  return {
    name,
    phone: phoneRaw ? normalizePhone(phoneRaw) : null,
    note: optStr(form, "note"),
  };
}

export async function createReaderAction(form: FormData) {
  await requireVolunteer();
  const data = readerFromForm(form);
  if (!data.name) back("/voluntario/leitores/novo", "erro", "Informe o nome.");
  const reader = await db.$transaction(async (tx) => {
    const cardNumber = await nextCardNumber(tx);
    return tx.reader.create({ data: { ...data, cardNumber, searchText: readerSearchText({ ...data, cardNumber }) } });
  });
  const then = str(form, "then");
  if (then === "emprestar") redirect(`/voluntario/emprestar?leitor=${reader.id}`);
  back(`/voluntario/leitores/${reader.id}`, "msg", "Leitor cadastrado.");
}

export async function updateReaderAction(form: FormData) {
  await requireVolunteer();
  const id = optInt(form, "id")!;
  const data = readerFromForm(form);
  const path = `/voluntario/leitores/${id}`;
  if (!data.name) back(path, "erro", "Informe o nome.");
  const current = await db.reader.findUniqueOrThrow({ where: { id } });
  await db.reader.update({
    where: { id },
    data: { ...data, active: form.get("active") === "on", searchText: readerSearchText({ ...data, cardNumber: current.cardNumber }) },
  });
  back(path, "msg", "Dados do leitor salvos.");
}

// ---------- circulação (formulários simples) ----------

export async function renewAction(form: FormData) {
  await requireVolunteer();
  const loanId = optInt(form, "loanId")!;
  const path = safePath(str(form, "back"), "/voluntario");
  const loan = await attempt(path, () => renewLoan({ loanId }));
  revalidatePath("/voluntario");
  const d = loan.dueDate;
  back(path, "msg", `Renovado: “${loan.copy.title.title}” agora vence em ${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}.`);
}

export async function reserveAction(form: FormData) {
  const v = await requireVolunteer();
  const titleId = optInt(form, "titleId")!;
  const path = `/voluntario/acervo/${titleId}`;
  const who = str(form, "reader");
  if (!who) back(path, "erro", "Informe o leitor (nome ou carteirinha).");
  const scan = parseScan(who);
  let readerId: number;
  if (scan?.kind === "reader") {
    const r = await db.reader.findUnique({ where: { cardNumber: scan.cardNumber } });
    if (!r) back(path, "erro", `Carteirinha ${who} não encontrada.`);
    readerId = r.id;
  } else {
    const found = await searchReaders(who, 6);
    if (found.length === 0) back(path, "erro", `Nenhum leitor encontrado para “${who}”.`);
    if (found.length > 1) {
      back(path, "erro", `Mais de um leitor encontrado: ${found.map((r) => `${r.name} (L${String(r.cardNumber).padStart(4, "0")})`).join(", ")}. Use o código da carteirinha.`);
    }
    readerId = found[0].id;
  }
  await attempt(path, () => reserveTitle({ titleId, readerId, by: v.device }));
  back(path, "msg", "Reserva registrada. O leitor entra na fila deste título.");
}

export async function cancelReservationAction(form: FormData) {
  await requireVolunteer();
  const id = optInt(form, "reservationId")!;
  const path = safePath(str(form, "back"), "/voluntario");
  const passed = await attempt(path, () => cancelReservation(id));
  back(path, "msg", passed ? `Reserva cancelada. O exemplar foi separado para ${passed.reader.name}, o próximo da fila.` : "Reserva cancelada.");
}

// ---------- ajustes ----------

export async function saveSettingsAction(form: FormData) {
  await requireVolunteer();
  const maxRenewals = optInt(form, "maxRenewals");
  const loanDays = optInt(form, "loanDays");
  if (maxRenewals === null || maxRenewals < 0 || maxRenewals > 20) back("/voluntario/ajustes", "erro", "Limite de renovações inválido.");
  if (loanDays === null || loanDays < 1 || loanDays > 120) back("/voluntario/ajustes", "erro", "Prazo de empréstimo inválido.");
  await setSetting("maxRenewals", String(maxRenewals));
  await setSetting("loanDays", String(loanDays));
  const name = str(form, "libraryName");
  if (name) await setSetting("libraryName", name.slice(0, 120));
  const reminder = str(form, "reminderTemplate");
  if (reminder) await setSetting("reminderTemplate", reminder.slice(0, 1000));
  const reservation = str(form, "reservationTemplate");
  if (reservation) await setSetting("reservationTemplate", reservation.slice(0, 1000));
  back("/voluntario/ajustes", "msg", "Ajustes salvos.");
}

export async function renameDeviceAction(form: FormData) {
  const v = await requireVolunteer();
  await renameDevice(v, str(form, "device"));
  back("/voluntario/ajustes", "msg", "Apelido deste celular atualizado.");
}

export async function changePinAction(form: FormData) {
  const v = await requireVolunteer();
  const current = str(form, "current");
  const next = str(form, "next");
  if (!isValidPin(next)) back("/voluntario/ajustes", "erro", "O novo PIN deve ter de 4 a 12 números.");
  if (next !== str(form, "confirm")) back("/voluntario/ajustes", "erro", "A confirmação do novo PIN não confere.");
  const r = await changePin(v, current, next);
  if (!r.ok) back("/voluntario/ajustes", "erro", r.error);
  back("/voluntario/ajustes", "msg", "PIN trocado. Os outros celulares vão pedir o novo PIN.");
}

export async function logoutAction() {
  await logout();
  redirect("/");
}
