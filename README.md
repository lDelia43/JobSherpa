# JobSherpa

**No es un buscador más. Es el camino guiado.**

Plataforma web que ayuda a devs de LatAm a conseguir trabajo combinando tres capas:
descubrimiento de vacantes con matching de perfil, verificación de skill real
(GitHub + retos técnicos en sandbox) y prep de entrevista técnica específica por
vacante vía IA (BYOK).

Requerimientos completos en `JobSherpa-Requerimientos-MVP.md` (documento fuente del proyecto).

## Stack

| Capa | Tecnología |
|---|---|
| Backend / worker de ingesta | NestJS (apps/api, puerto 4000) |
| Frontend | Next.js App Router (apps/web, puerto 3000) |
| Base de datos | PostgreSQL 16 + pgvector (Docker) |
| ORM | Prisma |
| Sandbox de retos | Piston self-hosted (Docker) |
| Tipos compartidos | packages/shared (zod + TS) |

## Arranque rápido

```bash
# 1. Variables de entorno
cp .env.example .env
# generar la master key de encriptación y pegarla en ENCRYPTION_MASTER_KEY:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 2. Base de datos + sandbox
docker compose up -d

# 3. Dependencias + schema
npm install
npm run build -w packages/shared
npm run migrate -w apps/api      # prisma migrate dev
npm run seed -w apps/api         # 3 retos técnicos + 10 vacantes de ejemplo

# 4. Runtimes del sandbox (una sola vez)
curl -X POST http://localhost:2000/api/v2/packages -H "content-type: application/json" -d '{"language":"node","version":"20.11.1"}'
curl -X POST http://localhost:2000/api/v2/packages -H "content-type: application/json" -d '{"language":"python","version":"3.9.4"}'
curl -X POST http://localhost:2000/api/v2/packages -H "content-type: application/json" -d '{"language":"typescript","version":"5.0.3"}'

# 5. Correr (dos terminales)
npm run dev:api
npm run dev:web
```

Web en http://localhost:3000 — API en http://localhost:4000.

## Ingesta de vacantes

- Corre sola cada 3 horas (cron del worker) contra fuentes permitidas:
  boards públicos de Greenhouse y postings públicos de Lever (sin API key), y
  Adzuna si cargás `ADZUNA_APP_ID/KEY`. Nunca scraping con login (ver sección 5
  del documento de requerimientos).
- Disparo manual en desarrollo: `curl -X POST http://localhost:4000/ingestion/run`
- Upsert por `(source, externalId)`: correr la ingesta N veces no duplica filas.
- Nota: para cambiar el cron, `INGESTION_CRON` debe estar en el entorno real del
  proceso (el decorador se evalúa antes de que se cargue `.env`).

## IA y matching

- **BYOK**: cada usuario carga su API key (Claude / OpenAI / endpoint compatible)
  en Ajustes de IA. Se guarda encriptada (AES-256-GCM con `ENCRYPTION_MASTER_KEY`)
  y nunca vuelve al frontend.
- **Tier gratuito**: si configurás `PLATFORM_ANTHROPIC_KEY` o `PLATFORM_OPENAI_KEY`,
  los usuarios sin key propia tienen `FREE_TIER_PREP_LIMIT` generaciones de prep.
- **Matching**: con `PLATFORM_OPENAI_KEY` usa embeddings (pgvector, coseno) mezclados
  con un score determinístico; sin key funciona igual con score por overlap de
  stack + seniority + modalidad (fallback activo hoy).

## Sandbox de retos técnicos

El código de los usuarios corre en Piston self-hosted (contenedor aislado, sin
acceso al filesystem del host, límites de tiempo y memoria por ejecución) —
jamás en el proceso del backend. La API pública de emkc.org es whitelist-only
desde feb/2026, por eso va self-hosted en el compose.

## Verificación rápida (criterios del MVP)

```bash
npm run lint && npm run build          # typecheck + builds
curl -X POST http://localhost:4000/ingestion/run   # x2 → mismo conteo de filas
curl http://localhost:4000/analytics/report        # reporte agregado sin PII
```

El flujo completo (sección 8 del doc): landing → perfil → verificar skill →
ajustes de IA → matches → detalle → prep.
