import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gera um servidor Node enxuto em .next/standalone, usado na imagem Docker.
  output: "standalone",
  // O sistema é todo dinâmico (dados do banco a cada acesso); não usamos Cache Components.
  cacheComponents: false,
  poweredByHeader: false,
  serverExternalPackages: ["mariadb"],
  experimental: {
    // A importação de planilha manda o acervo inteiro numa ação (até ~5 MB).
    serverActions: { bodySizeLimit: "6mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
