#!/bin/sh
# Au démarrage : attend la base, puis crée les tables si la base est vide (premier lancement seulement).
# Ne touche JAMAIS une base qui contient déjà les tables : les mises à jour de structure se font toutes seules
# à la première connexion (migrations automatiques de la plateforme).
# ---------- PostgreSQL (Supabase) ----------
if [ "${DB_TYPE:-mysql}" = "pgsql" ]; then
  export PGPASSWORD="$DB_PASSWORD"
  case "${DB_SSL:-require}" in 0|false|non|no|off|disable) export PGSSLMODE=disable;; 1|true|oui|yes|on|"") export PGSSLMODE=require;; *) export PGSSLMODE="$DB_SSL";; esac
  CNX="host=${DB_HOST} port=${DB_PORT:-5432} dbname=${DB_NAME:-postgres} user=${DB_USER}"
  echo "[DGS] PostgreSQL : attente de ${DB_HOST} ..."
  i=0; until psql "$CNX" -Atqc "SELECT 1" >/dev/null 2>&1; do i=$((i+1)); if [ $i -ge 40 ]; then echo "[DGS] Supabase injoignable après 2 minutes : vérifiez DB_HOST (Session pooler), DB_USER (postgres.xxxx) et DB_PASSWORD. Le site démarre quand même."; exit 0; fi; sleep 3; done
  echo "[DGS] Mise à niveau de la structure (sans rien effacer) ..."
  if psql "$CNX" -v ON_ERROR_STOP=1 -q -f /opt/dgs/dgs_postgresql.sql; then echo "[DGS] Structure prête (schéma dgs)."; else echo "[DGS] ERREUR pendant la mise à niveau de la structure (voir le message ci-dessus)."; fi
  psql "$CNX" -q -c "CREATE TABLE IF NOT EXISTS dgs.plateforme_en_ligne (depuis timestamp(0) NOT NULL DEFAULT now()); INSERT INTO dgs.plateforme_en_ligne (depuis) SELECT now() WHERE NOT EXISTS (SELECT 1 FROM dgs.plateforme_en_ligne); ALTER TABLE dgs.plateforme_en_ligne ENABLE ROW LEVEL SECURITY;" >/dev/null 2>&1
  case "${DGS_DEMO:-0}" in 1|true|oui|yes|on)
    D=$(psql "$CNX" -Atqc "SELECT COUNT(*) FROM dgs.fiches WHERE code_ecole = 'TST-301'" 2>/dev/null || echo 0)
    if [ "$D" = "0" ] && [ -f /opt/dgs/demo_12_ecoles_pg.sql ]; then echo "[DGS] DGS_DEMO=1 : ajout des 12 écoles de démonstration ..."; psql "$CNX" -v ON_ERROR_STOP=1 -q -f /opt/dgs/demo_12_ecoles_pg.sql && echo "[DGS] Démonstration ajoutée."; fi;;
  esac
  exit 0
fi
# ---------- MySQL / MariaDB ----------
DB_HOST=${DB_HOST:-127.0.0.1}; DB_PORT=${DB_PORT:-3306}; DB_NAME=${DB_NAME:-dgs_evaluation}
U=${DB_ADMIN_USER:-$DB_USER}; P=${DB_ADMIN_PASSWORD:-$DB_PASSWORD}
SSL=""; case "${DB_SSL:-0}" in 1|true|oui|yes|on) SSL="--ssl";; esac
export MYSQL_PWD="$P"
q() { mariadb $SSL -h "$DB_HOST" -P "$DB_PORT" -u "$U" -N -B "$@"; }
echo "[DGS] Attente de la base $DB_HOST:$DB_PORT ..."
i=0; until q -e "SELECT 1" >/dev/null 2>&1; do i=$((i+1)); if [ $i -ge 60 ]; then echo "[DGS] Base injoignable après 3 minutes : le site démarre quand même (vérifiez DB_HOST, DB_USER, DB_PASSWORD)."; exit 0; fi; sleep 3; done
q -e "CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci" 2>/dev/null
N=$(q -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$DB_NAME' AND table_name='utilisateurs'")
if [ "$N" = "0" ]; then
  echo "[DGS] Base vide : création des tables (sql/dgs_evaluation.sql) ..."
  sed -e '/^DROP DATABASE/d' -e '/^CREATE DATABASE/,/;/d' -e '/^USE /d' -e "s/dgs_evaluation\./\`$DB_NAME\`./g" /opt/dgs/dgs_evaluation.sql > /tmp/base.sql
  if q "$DB_NAME" < /tmp/base.sql; then echo "[DGS] Tables créées. Connectez-vous avec le compte superadmin et son mot de passe de départ : la plateforme oblige à le changer tout de suite."
  else echo "[DGS] ERREUR pendant la création des tables."; fi
  rm -f /tmp/base.sql
else
  echo "[DGS] Base déjà prête ($DB_NAME) : rien à créer."
fi
case "${DGS_DEMO:-0}" in 1|true|oui|yes|on)
  [ -f /opt/dgs/demo_12_ecoles.sql ] || { echo "[DGS] DGS_DEMO=1 mais render/demo_12_ecoles.sql est absent."; exit 0; }
  D=$(q "$DB_NAME" -e "SELECT COUNT(*) FROM fiches WHERE code_ecole='TST-301'" 2>/dev/null || echo 0)
  if [ "$D" = "0" ]; then echo "[DGS] DGS_DEMO=1 : ajout des 12 écoles de démonstration ..."; q "$DB_NAME" < /opt/dgs/demo_12_ecoles.sql && echo "[DGS] Démonstration ajoutée."; fi;;
esac
exit 0
