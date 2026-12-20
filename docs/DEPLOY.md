# Deploy na VPS

O sistema roda em um container Docker, publicado só em `127.0.0.1:3100`. O Nginx nativo faz o HTTPS na frente, e o banco é um banco dedicado no MariaDB 11.8 nativo, que escuta só em `127.0.0.1:3306`. Nada novo fica exposto na internet além do site.

Os passos abaixo ainda **não foram executados**. Eles ficam para quando o subdomínio estiver escolhido.

## 1. DNS

Crie um registro `A` do subdomínio (por exemplo `biblioteca.viniciusingracio.tech`) apontando para o IP da VPS.

## 2. Banco e usuário dedicados

```sql
-- sudo mariadb
CREATE DATABASE biblioteca CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'biblioteca'@'127.0.0.1' IDENTIFIED BY 'uma-senha-forte';
GRANT ALL PRIVILEGES ON biblioteca.* TO 'biblioteca'@'127.0.0.1';
FLUSH PRIVILEGES;
```

O container usa a rede do host, então conecta como `127.0.0.1`. O usuário só tem acesso a esse banco.

## 3. Pasta do sistema

```bash
sudo mkdir -p /opt/biblioteca && cd /opt/biblioteca
# copie deploy/docker-compose.yml para cá
# copie deploy/env.example para .env e preencha
sudo chmod 600 .env
openssl rand -hex 32     # use como SESSION_SECRET
```

## 4. Imagem

A cada push na `main`, o GitHub Actions gera a imagem `ghcr.io/viniciusingracio/biblio-ietrd:latest`. Se o repositório for privado, a VPS precisa fazer login no GHCR uma vez, com um token (classic) que tenha só `read:packages`:

```bash
echo SEU_TOKEN | docker login ghcr.io -u viniciusingracio --password-stdin
```

Depois:

```bash
cd /opt/biblioteca
docker compose pull
docker compose up -d
docker compose logs -f     # deve mostrar as migrações aplicadas e "Ready"
curl -I http://127.0.0.1:3100
```

Na subida, o container aplica as migrações pendentes do banco sozinho.

## 5. Nginx e HTTPS

```bash
sudo cp nginx-biblioteca.conf /etc/nginx/sites-available/biblioteca   # ajuste server_name
sudo ln -s /etc/nginx/sites-available/biblioteca /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d biblioteca.viniciusingracio.tech
```

O certbot cria o bloco 443, o redirecionamento de http para https e a renovação automática.

## 6. Backup diário

```bash
sudo cp backup.sh /opt/biblioteca/backup.sh && sudo chmod 700 /opt/biblioteca/backup.sh
# /root/.my.cnf (chmod 600):
# [mysqldump]
# user=biblioteca
# password=uma-senha-forte
# host=127.0.0.1
sudo crontab -e
# 30 3 * * * /opt/biblioteca/backup.sh >> /var/log/biblioteca-backup.log 2>&1
```

Guarda 30 dias em `/var/backups/biblioteca`. Para a cópia fora da VPS, configure o `rclone` e a variável `BACKUP_REMOTE`, ou baixe a pasta periodicamente.

Para restaurar: `gunzip -c arquivo.sql.gz | mariadb biblioteca`.

## 7. Deploy automático (opcional)

O workflow `docker.yml` tem um passo de deploy por SSH, desligado por padrão. Para ligar, no GitHub (Settings → Secrets and variables → Actions):

- segredos `VPS_HOST`, `VPS_USER` e `VPS_SSH_KEY` (chave de um usuário que possa rodar `docker compose` em `/opt/biblioteca`);
- variável `DEPLOY_ENABLED` = `true`.

Com isso, cada push na `main` gera a imagem e atualiza o container.

## Recursos

O compose limita o container a 512 MB de RAM, bem abaixo dos 7,7 GiB da VPS. A imagem ocupa cerca de 680 MB em disco, a maior parte é o Prisma CLI usado nas migrações.
