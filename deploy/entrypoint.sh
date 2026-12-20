#!/bin/sh
# Aplica as migrações pendentes do banco e sobe o servidor.
set -e
cd /opt/prisma
node node_modules/prisma/build/index.js migrate deploy
cd /app
exec node server.js
