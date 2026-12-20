export const TIME_ZONE = "America/Sao_Paulo";

/** Data de hoje no fuso da biblioteca, como Date em 00:00 UTC (formato usado nas colunas @db.Date). */
export function todayLocal(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // AAAA-MM-DD
  return new Date(`${parts}T00:00:00.000Z`);
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

/** Diferença em dias entre duas datas (sem hora). Positivo se b é depois de a. */
export function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/** Formata uma coluna @db.Date (meia-noite UTC) como 22/12. */
export function formatDay(date: Date, withYear = false): string {
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  return withYear ? `${dd}/${mm}/${date.getUTCFullYear()}` : `${dd}/${mm}`;
}

/** Formata um instante (DateTime comum) no fuso da biblioteca. */
export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/** "vence hoje", "vence em 3 dias", "atrasado há 2 dias". */
export function dueLabel(dueDate: Date, today: Date = todayLocal()): string {
  const diff = daysBetween(today, dueDate);
  if (diff === 0) return "vence hoje";
  if (diff === 1) return "vence amanhã";
  if (diff > 1) return `vence em ${diff} dias`;
  if (diff === -1) return "atrasado há 1 dia";
  return `atrasado há ${-diff} dias`;
}
