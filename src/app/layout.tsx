import type { Metadata, Viewport } from "next";
import "./globals.css";

const libraryName = process.env.LIBRARY_NAME ?? "Biblioteca do IETRD";

export const metadata: Metadata = {
  title: { default: libraryName, template: `%s · ${libraryName}` },
  description: "Catálogo da biblioteca: pesquise livros e veja se estão disponíveis.",
  applicationName: libraryName,
  appleWebApp: { capable: true, title: "Biblioteca", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#1f5a64",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
