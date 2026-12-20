/** Remove acentos, passa para minúsculas e troca pontuação por espaço. */
export function normalize(s: string | null | undefined): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function buildSearchText(parts: Array<string | number | null | undefined>): string {
  return normalize(parts.filter((p) => p !== null && p !== undefined && p !== "").join(" "));
}

/** Número do livro com 4 dígitos: 123 -> "0123". */
export function padNumber(n: number): string {
  return String(n).padStart(4, "0");
}

/** Código do exemplar: número + sufixo, ex. 0123-1. */
export function copyCode(number: number, suffix: number): string {
  return `${padNumber(number)}-${suffix}`;
}

/** Código da carteirinha: L0001. */
export function readerCode(cardNumber: number): string {
  return `L${padNumber(cardNumber)}`;
}

export type ScanResult =
  | { kind: "copy"; code: string }
  | { kind: "reader"; cardNumber: number }
  | null;

/**
 * Interpreta o texto lido de um QR (ou digitado).
 * Exemplar: "0123-1", "123-1" ou uma URL terminada em /c/0123-1.
 * Leitor: "L0001" ou "L1".
 */
export function parseScan(raw: string): ScanResult {
  const text = raw.trim();
  if (!text) return null;
  const reader = /^L\s*-?\s*(\d{1,6})$/i.exec(text);
  if (reader) return { kind: "reader", cardNumber: Number(reader[1]) };
  const copy = /(?:^|\/c\/)(\d{1,6})\s*-\s*(\d{1,3})\/?$/.exec(text);
  if (copy) return { kind: "copy", code: copyCode(Number(copy[1]), Number(copy[2])) };
  return null;
}

/** Deixa só dígitos e acrescenta o 55 do Brasil quando faltar. */
export function normalizePhone(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

/** Formata 5511987654321 como (11) 98765-4321. */
export function formatPhone(raw: string | null | undefined): string {
  const d = normalizePhone(raw);
  if (!d) return "";
  const local = d.startsWith("55") && (d.length === 12 || d.length === 13) ? d.slice(2) : d;
  if (local.length === 11) return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  if (local.length === 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  return raw ?? "";
}

/** Link wa.me que abre o WhatsApp com a mensagem já escrita. */
export function whatsappLink(phone: string | null | undefined, message: string): string | null {
  const d = normalizePhone(phone);
  if (!d) return null;
  return `https://wa.me/${d}?text=${encodeURIComponent(message)}`;
}

/** Troca {chave} pelos valores. Chaves desconhecidas ficam como estão. */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? values[k] : m));
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}
