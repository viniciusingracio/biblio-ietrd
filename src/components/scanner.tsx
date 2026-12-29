"use client";

import { useEffect, useRef, useState } from "react";
import type QrScannerType from "qr-scanner";

/**
 * Lê QR codes pela câmera do celular, direto no navegador.
 * Também aceita texto digitado (código, número, título ou nome), para quando a câmera não ajudar.
 */
export function Scanner({
  onCode,
  placeholder = "Ou digite o número ou o título",
  busy = false,
}: {
  onCode: (text: string) => void;
  placeholder?: string;
  busy?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScannerType | null>(null);
  const onCodeRef = useRef(onCode);
  // A câmera lê o mesmo QR várias vezes por segundo: só repassamos uma leitura por código a cada 3 s.
  const lastRef = useRef<{ text: string; at: number }>({ text: "", at: 0 });
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [typed, setTyped] = useState("");

  useEffect(() => {
    onCodeRef.current = onCode;
  }, [onCode]);

  useEffect(() => {
    if (!cameraOn || !videoRef.current) return;
    let cancelled = false;
    (async () => {
      const { default: QrScanner } = await import("qr-scanner");
      if (cancelled || !videoRef.current) return;
      const scanner = new QrScanner(
        videoRef.current,
        (result) => {
          const now = Date.now();
          if (result.data === lastRef.current.text && now - lastRef.current.at < 3000) return;
          lastRef.current = { text: result.data, at: now };
          navigator.vibrate?.(80);
          onCodeRef.current(result.data);
        },
        { returnDetailedScanResult: true, highlightScanRegion: true, preferredCamera: "environment", maxScansPerSecond: 8 },
      );
      scannerRef.current = scanner;
      try {
        await scanner.start();
      } catch {
        if (!cancelled) {
          setCameraError(
            "Não consegui abrir a câmera. Verifique a permissão do navegador (o site precisa estar em https) ou digite no campo abaixo.",
          );
          setCameraOn(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      scannerRef.current?.destroy();
      scannerRef.current = null;
    };
  }, [cameraOn]);

  function submitTyped(e: React.FormEvent) {
    e.preventDefault();
    const text = typed.trim();
    if (!text) return;
    onCode(text);
    setTyped("");
  }

  return (
    <div className="space-y-3">
      {cameraOn ? (
        <div className="relative overflow-hidden rounded-2xl bg-black">
          <video ref={videoRef} className="aspect-square w-full object-cover sm:aspect-video" muted playsInline />
          {busy && (
            <div className="absolute inset-x-0 bottom-0 bg-black/60 py-2 text-center text-sm text-white">Registrando…</div>
          )}
          <button
            type="button"
            onClick={() => setCameraOn(false)}
            className="btn btn-sm absolute top-2 right-2 bg-black/60 text-white"
          >
            Fechar câmera
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setCameraError(null);
            setCameraOn(true);
          }}
          className="btn-primary w-full py-4 text-lg"
        >
          📷 Ler QR com a câmera
        </button>
      )}
      {cameraError && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{cameraError}</p>}
      <form onSubmit={submitTyped} className="flex gap-2">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={placeholder}
          className="input"
          autoCapitalize="none"
          autoComplete="off"
          enterKeyHint="go"
        />
        <button type="submit" className="btn-secondary" disabled={busy}>
          OK
        </button>
      </form>
    </div>
  );
}
