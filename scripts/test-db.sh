#!/usr/bin/env bash
# Veritabanı testleri.
#   Supabase yereli ile:   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres pnpm db:test
#     (önce `supabase db reset` ile migration + seed yüklenmiş olmalı)
#   Düz Postgres ile:      WAVELY_FRESH_DB=1 DATABASE_URL=postgresql://... pnpm db:test
#     (veritabanını sıfırdan kurar: Supabase shim + migration'lar + seed; PostGIS/pg_cron yoksa o migration'lar atlanır)
set -euo pipefail
cd "$(dirname "$0")/.."

: "${DATABASE_URL:=postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
PSQL=(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q)
export PGOPTIONS="${PGOPTIONS:-} -c client_min_messages=warning"

if [[ "${WAVELY_FRESH_DB:-0}" == "1" ]]; then
  echo "→ Şema sıfırlanıyor"
  "${PSQL[@]}" -c "drop schema if exists public cascade; create schema public; drop schema if exists auth cascade; drop schema if exists tests cascade;"
  "${PSQL[@]}" -f supabase/tests/_supabase_shim.sql
  has_postgis=$("${PSQL[@]}" -tAc "select count(*) from pg_available_extensions where name = 'postgis'")
  has_cron=$("${PSQL[@]}" -tAc "select count(*) from pg_available_extensions where name = 'pg_cron'")
  for f in supabase/migrations/*.sql; do
    if [[ "$f" == *postgis* && "$has_postgis" == "0" ]]; then echo "  (PostGIS yok, atlandı: $f)"; continue; fi
    if [[ "$f" == *cron* && "$has_cron" == "0" ]]; then echo "  (pg_cron yok, atlandı: $f)"; continue; fi
    echo "  migration: $f"
    "${PSQL[@]}" -f "$f"
  done
  echo "  seed: supabase/seed.sql"
  "${PSQL[@]}" -f supabase/seed.sql
fi

"${PSQL[@]}" -f supabase/tests/_helpers.sql
# Testler tek transaction içinde çalışır ve geri alınır; veritabanı kirlenmez.
for t in supabase/tests/[0-9]*.sql; do
  echo "→ $t"
  { echo "begin;"; echo "set client_min_messages = notice;"; cat "$t"; echo "rollback;"; } | "${PSQL[@]}" -o /dev/null 2>&1 | sed -E 's/^(psql:[^ ]+ )?NOTICE:  /  /'
done
