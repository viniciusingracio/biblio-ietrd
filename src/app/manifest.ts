import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: process.env.LIBRARY_NAME ?? "Biblioteca do IETRD",
    short_name: "Biblioteca",
    description: "Catálogo e empréstimos da biblioteca",
    start_url: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#1f5a64",
    lang: "pt-BR",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
