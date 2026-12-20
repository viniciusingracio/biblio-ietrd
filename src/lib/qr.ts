import QRCode from "qrcode";

/** SVG do QR (sem margem), para embutir direto na página de impressão. */
export async function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
}

/** Endereço público do sistema, usado no QR dos livros. */
export function appUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
