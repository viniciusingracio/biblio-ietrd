# Biblioteca do IETRD

Sistema da biblioteca do Instituto Espírita: catálogo público para os leitores e área do voluntário para empréstimos, tudo pensado para o celular.

## O que faz

**Catálogo público** (sem login)
- Busca por título, autor, assunto ou número, sem diferenciar acentos e tolerando pequenos erros de digitação.
- Navegação por assunto, localização na estante e disponibilidade (“2 de 3 disponíveis”, ou a data prevista de devolução).
- Nunca mostra quem está com o livro.

**Área do voluntário** (PIN compartilhado, o celular fica conectado por 180 dias)
- Emprestar: lê a carteirinha do leitor e o QR de cada livro pela câmera do celular. Prazo de 15 dias.
- Devolver: lê o QR do livro. Se houver reserva, avisa para separar o exemplar e oferece o aviso por WhatsApp.
- Renovar (até o limite definido em Ajustes, e só se ninguém estiver na fila), reservar e cancelar reserva.
- Painel com atrasados, vencimentos dos próximos dias e reservas separadas; botão **Lembrar no WhatsApp** abre a conversa com a mensagem pronta (link `wa.me`, sem custo).
- Cadastro de livros, exemplares (código `0123-1`, `0123-2`…), assuntos e leitores (carteirinha `L0001`).
- Folhas de etiquetas QR para papel adesivo A4 (65, 33 ou 21 por folha) e carteirinhas para recortar.
- Importação do acervo por planilha CSV ou colando as linhas da planilha.
- Ajustes: prazo, limite de renovações, textos das mensagens, troca do PIN (desconecta os outros celulares) e apelido do celular, que fica registrado em cada empréstimo.

## Tecnologia

Next.js 16 (TypeScript, App Router, Server Actions), Tailwind 4, Prisma 7 com o adaptador MariaDB, `qr-scanner` para a câmera e `qrcode` para as etiquetas. Roda em um container Docker atrás do Nginx, usando o MariaDB que já existe na VPS.

## Rodar localmente

Precisa de Node 22 e de um MariaDB (ou MySQL).

```bash
npm install
cp .env.example .env        # ajuste DATABASE_URL, SESSION_SECRET e INITIAL_PIN
npm run db:migrate          # cria as tabelas
npm run db:seed             # opcional: livros e leitores de exemplo
npm run dev                 # http://localhost:3000
```

A área do voluntário fica em `/voluntario`. No primeiro acesso, o PIN é o de `INITIAL_PIN`. A câmera só funciona em `https` ou em `localhost`.

## Testes

```bash
npm run lint
npm run typecheck
npm test                    # unitários
TEST_DATABASE_URL=mysql://usuario:senha@127.0.0.1:3306/biblio_test npm test   # inclui as regras de circulação no banco
```

O banco de teste precisa estar migrado (`DATABASE_URL=<mesmo endereço> npx prisma migrate deploy`) e é apagado pelos testes.

## Deploy

Veja [docs/DEPLOY.md](docs/DEPLOY.md). Os arquivos estão em [`deploy/`](deploy/).

## Estrutura

- `prisma/schema.prisma`: modelo de dados (assunto, título, exemplar, leitor, empréstimo, reserva, ajustes).
- `src/lib/`: regras da biblioteca (circulação, catálogo, importação, mensagens, sessão).
- `src/app/(publico)/`: catálogo público. `src/app/voluntario/`: área do voluntário. `src/app/imprimir/`: etiquetas e carteirinhas.
- `src/app/c/[codigo]`: destino do QR colado no livro; quem lê com a câmera comum cai na página do título.
