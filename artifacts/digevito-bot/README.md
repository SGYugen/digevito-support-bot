# 🎮 Digevito — Bot de Soporte GeForce NOW LATAM (Digevo)

Digevito es un bot de Discord con IA para la comunidad de GeForce NOW LATAM, gestionado por Digevo. Responde consultas técnicas, normaliza problemas, guarda estadísticas y genera reportes semanales.

---

## ⚙️ Variables de entorno requeridas

| Variable | Descripción |
|---|---|
| `DISCORD_TOKEN` | Token del bot de Discord |
| `DISCORD_GUILD_ID` | ID del servidor de Discord |
| `DISCORD_SUPPORT_CHANNEL_ID` | Canal de texto donde el bot responde |
| `DISCORD_FORUM_CHANNEL_ID` | Canal de foro donde el bot lee posts |
| `DISCORD_MOD_ROLE_ID` | Rol de moderadores (acceso a comandos) |
| `DISCORD_REPORT_CHANNEL_ID` | Canal donde se envían los reportes semanales |
| `DATABASE_URL` | URL de conexión PostgreSQL |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | Base URL de Replit AI (auto-configurado) |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | API Key de Replit AI (auto-configurado) |

---

## 🚀 Instalación

```bash
pnpm install
```

### Migrar base de datos

```bash
pnpm --filter @workspace/db run push
```

### Ejecutar en desarrollo

```bash
pnpm --filter @workspace/digevito-bot run dev
```

---

## 🤖 Cómo funciona

### Flujo de un mensaje de soporte:

1. Usuario escribe en el canal de soporte o crea un post en el foro
2. Digevito clasifica el mensaje (soporte / pago / off-topic / tóxico)
3. Si es soporte: busca problemas similares en la base de datos
4. Si no hay solución previa: busca en la web (DuckDuckGo) y genera respuesta con IA
5. Responde con un embed estructurado + botones
6. El usuario puede marcar como ✅ Solucionado

### Normalización de problemas:

Digevito agrupa mensajes similares bajo el mismo problema usando similitud semántica (Jaccard):
- "no conecta", "error de red", "no entra" → **"Problema de conexión"**

### Contexto de conversación:

El bot recuerda el contexto de cada usuario durante 5 minutos para no repetir preguntas.

---

## 🛡️ Reglas especiales

| Tipo | Respuesta |
|---|---|
| Pagos / cuentas | Redirige a soporte oficial únicamente |
| Tóxico / insultos | Advertencia y no continúa |
| Off-topic | Recuerda que el canal es solo para GeForce NOW |

---

## 📊 Comandos de moderadores

| Comando | Descripción |
|---|---|
| `/digevito-stats` | Estadísticas globales del bot |
| `/top-problemas [semana/mes]` | Problemas más reportados con selector |
| `/marcar-falso <caso_id>` | Marca un caso como falso positivo |
| `/revisar-casos` | Lista de casos abiertos sin resolver |

### Reporte semanal automático

Todos los domingos a las 10:00 AM (hora Chile) se envía un reporte al canal configurado con:
- Total de casos
- Tasa de solución
- Top 5 problemas de la semana
- Resumen generado con IA al estilo "stats de juego"

---

## 📁 Estructura del código

```
src/
├── index.ts               # Entrada principal
├── bot/
│   ├── client.ts          # Configuración del cliente Discord
│   ├── events/            # Handlers de eventos Discord
│   │   ├── ready.ts
│   │   ├── messageCreate.ts
│   │   ├── threadCreate.ts
│   │   └── interactionCreate.ts
│   └── commands/          # Comandos slash
│       ├── digevitoStats.ts
│       ├── topProblemas.ts
│       ├── marcarFalso.ts
│       └── revisarCasos.ts
├── services/
│   ├── ai.ts              # OpenAI (análisis, respuestas, reportes)
│   ├── database.ts        # Operaciones de base de datos
│   ├── search.ts          # Búsqueda web DuckDuckGo
│   ├── similarity.ts      # Similitud semántica (Jaccard)
│   ├── context.ts         # Gestión de contexto por usuario
│   └── scheduler.ts       # Reporte semanal automático
├── handlers/
│   ├── supportHandler.ts  # Lógica central de soporte
│   └── buttonHandler.ts   # Manejo de botones
├── utils/
│   ├── embeds.ts          # Constructores de embeds
│   └── constants.ts       # Constantes del sistema
└── types/
    └── index.ts           # Tipos TypeScript
```

---

## 🗄️ Cómo conectar tu base de datos propia

Si quieres usar una base de datos existente en lugar de la de Replit:

1. Edita la variable `DATABASE_URL` en los secrets
2. Asegúrate de que el schema Drizzle esté aplicado:
   ```bash
   pnpm --filter @workspace/db run push
   ```

Las tablas que crea Digevito son:
- `digevito_problems` — Problemas normalizados
- `digevito_solutions` — Soluciones guardadas
- `digevito_cases` — Casos individuales (instancias por usuario)

---

## 🌐 Cómo añadir más fuentes web

Edita `src/services/search.ts` para agregar otras APIs de búsqueda. La función `searchDuckDuckGo` puede ser extendida o reemplazada.

---

## 📦 Despliegue

El bot se ejecuta como un proceso permanente. En Replit, el workflow lo inicia automáticamente con:

```bash
pnpm --filter @workspace/digevito-bot run dev
```
