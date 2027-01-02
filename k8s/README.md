# Biblioteca no k3s (ambiente local de teste)

Roda a aplicação no k3s desta máquina, em **https://biblio.localhost**. É um ambiente de teste, separado da VPS: banco próprio e só dados fictícios. **Nunca importe dados reais de leitores aqui.**

O deploy da VPS (`docs/DEPLOY.md`) não muda.

## O que existe

| Arquivo | Para que serve |
|---|---|
| `namespace.yaml` | namespace `biblio` |
| `mariadb.yaml` | MariaDB 11.8, 1 réplica, volume persistente de 2 GB |
| `app.yaml` | aplicação com 2 réplicas, e o Service |
| `ingress.yaml` | HTTPS pelo Traefik e redirecionamento de HTTP |
| `migracao-job.yaml` | migrações do Prisma, uma vez por versão |
| `kustomization.yaml` | junta tudo; guarda a configuração e a versão em uso |
| `criar-segredos.sh` | cria senhas e certificado direto no cluster |
| `implantar.sh` | instala ou atualiza |
| `semear.sh` | carrega os dados fictícios de `prisma/seed.ts` |
| `testar-atualizacao.py` | atualiza com acessos contínuos e conta falhas |

## Instalar do zero

Precisa de k3s, Docker, `kubectl`, `openssl` e Python 3. Rode na raiz do repositório.

```bash
# 1. Acesso ao cluster (uma vez; dá ao seu usuário permissão de administrador)
mkdir -p ~/.kube
sudo install -m 600 -o "$USER" -g "$(id -gn)" /etc/rancher/k3s/k3s.yaml ~/.kube/config
export KUBECONFIG=~/.kube/config

# 2. Imagens: a da aplicação e a auxiliar do seed
docker build -t biblio-ietrd:v1 .
docker build --target build -t biblio-ietrd:seed .
docker save biblio-ietrd:v1 | sudo k3s ctr images import -

# 3. Segredos, aplicação e dados de teste
k8s/criar-segredos.sh
k8s/implantar.sh v1
k8s/semear.sh
```

## Acessar

- Abra https://biblio.localhost. O navegador avisa que o certificado é autoassinado, o que é esperado.
- O nome só funciona nesta máquina, não no celular.
- PIN da área do voluntário (`/voluntario`):

```bash
kubectl -n biblio get secret biblio-app -o jsonpath='{.data.INITIAL_PIN}' | base64 -d; echo
```

Esse é o PIN **inicial**. Se for trocado em Ajustes, vale o novo, guardado no banco.

## Atualizar

Use sempre uma versão nova (`v3`, `v4`...), sem reaproveitar o nome.

```bash
docker build -t biblio-ietrd:v3 .
docker save biblio-ietrd:v3 | sudo k3s ctr images import -
k8s/implantar.sh v3              # ou k8s/testar-atualizacao.py v3, para medir falhas
```

O `implantar.sh` espera o banco, roda as migrações e só então troca os pods, um por vez. Se as migrações falharem, ele para e a versão atual continua no ar. Ele também grava a versão no `kustomization.yaml`.

**Voltar:** `k8s/implantar.sh v2` (ou outra versão anterior). Isso troca a aplicação, mas **não desfaz migrações**.

**Migrações compatíveis:** durante a troca, as duas versões usam o mesmo banco. Para remover ou renomear uma coluna, faça em duas versões: primeiro o código deixa de usá-la, depois a migração a remove.

## Por que é assim

- **Migrações em um Job, não na subida dos pods.** A trava do Prisma contra execuções simultâneas expira em 10 segundos, sem ajuste, e a [documentação](https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production#advisory-locking) cita MySQL, não MariaDB. Os pods iniciam com `node server.js`, sem passar pelo `entrypoint.sh`.
- **`HOSTNAME=0.0.0.0`.** O Dockerfile usa `127.0.0.1`, que o Service não alcança.
- **Readiness em `/`, liveness em `/entrar`.** A primeira consulta o banco; a segunda, não. Assim, uma falha do banco tira os pods do ar sem reiniciá-los à toa.
- **Cookie de afinidade (`biblio_pod`).** Mantém cada navegador no mesmo pod, para uma página não buscar arquivos de outra versão.
- **Aviso de encerramento (`/tmp/encerrando`).** O Traefik continua mandando quem tem o cookie para um pod que está encerrando, enquanto ele estiver pronto. Por isso o pod se declara não pronto e espera 20 segundos antes de desligar.

## Resultado dos testes (01/01/2027)

| Atualização | Acessos | Falhas |
|---|---|---|
| `v1` → `v2`, antes do aviso de encerramento | 1.215 | 2 (HTTP 502) |
| `v2` → `v1` | 1.378 | 0 |
| `v1` → `v2` | 1.361 | 0 |
| `v2` → `v1` | 1.409 | 0 |

`v1` e `v2` são compilações diferentes do mesmo código, sem migração nova entre elas. O teste cobre a troca de pods, não uma mudança de banco.

## Limitações

- **Banco com 1 réplica:** se ele reiniciar, o site fica fora por instantes. Uma segunda réplica exigiria configurar replicação.
- **Formulário aberto durante uma atualização:** pode dar erro ao enviar. Recarregar a página resolve.
- **Tentativas de PIN:** o limite de 5 fica na memória de cada pod, então pode chegar a cerca de 10 e zera a cada atualização. Resolva antes de publicar.
- **Sem backup:** o `deploy/backup.sh` é só da VPS.
- **Certificado:** vale 1 ano. Para renovar, apague o Secret `biblio-tls` e rode `k8s/criar-segredos.sh`.

## Rede e firewall

Nada aqui altera o ufw. O Traefik do k3s atende nas portas 80 e 443 também pelo IP da rede local. O nome `biblio.localhost` não funciona em outros aparelhos, mas **isso não é uma barreira**: alguém na mesma rede pode chegar ao site informando o nome manualmente.

Ao configurar o ufw, considere que o k3s encaminha essas portas por regras próprias, que podem não passar pelas regras comuns de entrada. Teste o bloqueio a partir de outro aparelho. Não redirecione as portas 80 e 443 no roteador.

## Segredos

Senhas, PIN e chave do certificado existem só no cluster; nenhum arquivo daqui os contém. Não apague os Secrets `mariadb` e `biblio-app` enquanto o volume existir: a senha do banco é definida na primeira subida e uma nova não funcionaria.

## Problemas comuns

```bash
kubectl -n biblio get pods,jobs
kubectl -n biblio logs -l app=biblio --tail=50 --prefix
kubectl -n biblio logs mariadb-0 --tail=50
kubectl -n biblio describe pod <nome>
```

- **`ErrImageNeverPull`:** a imagem dessa versão não foi importada no k3s.
- **API lenta durante um build:** o disco desta máquina é mecânico. Evite atualizar durante um `docker build`.

## Remover tudo

**Apaga também o banco de teste e os segredos, sem volta:**

```bash
kubectl delete namespace biblio
```
