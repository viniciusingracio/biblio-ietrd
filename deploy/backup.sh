#!/bin/bash
# Backup diário do banco da biblioteca: mysqldump compactado, guarda os últimos 30 dias.
# Instale em /opt/biblioteca/backup.sh e agende (crontab -e do root):
#   30 3 * * * /opt/biblioteca/backup.sh >> /var/log/biblioteca-backup.log 2>&1
# As credenciais ficam em /opt/biblioteca/backup.cnf (seção [client], chmod 600), não neste arquivo.
# Usamos um arquivo próprio para não mexer em /root/.my.cnf, que outros sites da VPS podem usar.
# Para a cópia fora da VPS, configure BACKUP_REMOTE (rclone) ou copie a pasta por outro meio.
set -euo pipefail

DB="${BACKUP_DB:-biblioteca}"
DIR="${BACKUP_DIR:-/var/backups/biblioteca}"
KEEP_DAYS="${BACKUP_KEEP_DAYS:-30}"
CNF="${BACKUP_CNF:-/opt/biblioteca/backup.cnf}"
STAMP="$(date +%Y-%m-%d_%H%M)"

mkdir -p "$DIR"
chmod 700 "$DIR"
mysqldump --defaults-extra-file="$CNF" --single-transaction --routines --triggers "$DB" | gzip -9 > "$DIR/$DB-$STAMP.sql.gz"
find "$DIR" -name "$DB-*.sql.gz" -type f -mtime +"$KEEP_DAYS" -delete

if [ -n "${BACKUP_REMOTE:-}" ] && command -v rclone >/dev/null 2>&1; then
  rclone copy "$DIR/$DB-$STAMP.sql.gz" "$BACKUP_REMOTE"
fi
echo "$(date -Is) backup ok: $DIR/$DB-$STAMP.sql.gz"
