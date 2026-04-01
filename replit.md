# Workspace

## Overview

pnpm workspace monorepo usando TypeScript. Contiene el bot de Discord Digevito para soporte técnico de GeForce NOW LATAM (Digevo).

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Bot**: discord.js v14 + OpenAI

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/        # Express API server
│   └── digevito-bot/      # Bot de Discord Digevito
├── lib/
│   ├── api-spec/          # OpenAPI spec + Orval codegen
│   ├── api-client-react/  # Generated React Query hooks
│   ├── api-zod/           # Generated Zod schemas
│   └── db/                # Drizzle ORM schema + DB connection
│       └── src/schema/
│           └── digevito.ts  # Schema del bot (problems, solutions, cases)
├── scripts/
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Digevito Bot

Bot de soporte técnico con IA para GeForce NOW LATAM en Discord.

### Variables de entorno requeridas

- `DISCORD_TOKEN` — Token del bot
- `DISCORD_GUILD_ID` — ID del servidor (1424186684320251975)
- `DISCORD_SUPPORT_CHANNEL_ID` — Canal de soporte (1487175233529053315)
- `DISCORD_MOD_ROLE_ID` — Rol moderador (1486483938665959596)
- `DISCORD_REPORT_CHANNEL_ID` — Canal de reportes (1487175466996465675)
- `DISCORD_FORUM_CHANNEL_ID` — Canal de foro (1487175707007258826)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — Auto-configurado por Replit
- `AI_INTEGRATIONS_OPENAI_API_KEY` — Auto-configurado por Replit

### Intents de Discord requeridos (privilegiados)

Activar en discord.com/developers → Bot → Privileged Gateway Intents:
- Server Members Intent
- Message Content Intent

### Comandos slash (solo moderadores)

- `/digevito-stats` — Estadísticas globales
- `/top-problemas [semana|mes]` — Top problemas con selector
- `/marcar-falso <caso_id>` — Falso positivo
- `/revisar-casos` — Casos abiertos

### Tablas de base de datos

- `digevito_problems` — Problemas normalizados con keywords
- `digevito_solutions` — Soluciones guardadas
- `digevito_cases` — Casos individuales por usuario

### Ejecutar

```bash
pnpm --filter @workspace/digevito-bot run dev
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

## Root Scripts

- `pnpm run build` — typecheck + build todos los packages
- `pnpm run typecheck` — typecheck completo

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for validation and `@workspace/db` for persistence.

### `artifacts/digevito-bot` (`@workspace/digevito-bot`)

Bot de Discord Digevito. Usa discord.js v14, OpenAI (Replit AI Integrations) y `@workspace/db`.

### `lib/db` (`@workspace/db`)

Drizzle ORM con PostgreSQL. Exporta cliente y schema.

- Schema digevito: `src/schema/digevito.ts`
- Push migrations: `pnpm --filter @workspace/db run push`
