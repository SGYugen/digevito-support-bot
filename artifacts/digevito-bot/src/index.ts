import { createClient } from "./bot/client.js";

const REQUIRED_ENV = [
  "DISCORD_TOKEN",
  "DISCORD_GUILD_ID",
  "DISCORD_SUPPORT_CHANNEL_ID",
  "DISCORD_MOD_ROLE_ID",
  "DISCORD_REPORT_CHANNEL_ID",
  "DISCORD_FORUM_CHANNEL_ID",
  "AI_INTEGRATIONS_OPENAI_BASE_URL",
  "AI_INTEGRATIONS_OPENAI_API_KEY",
  "DATABASE_URL",
];

for (const key of REQUIRED_ENV) {
  if (!process.env[key]) {
    console.error(`[Digevito] ❌ Variable de entorno requerida no configurada: ${key}`);
    process.exit(1);
  }
}

console.log("[Digevito] 🚀 Iniciando bot...");

const client = createClient();

client.login(process.env.DISCORD_TOKEN).catch((err) => {
  console.error("[Digevito] ❌ Error al conectar con Discord:", err);
  process.exit(1);
});

process.on("SIGTERM", () => {
  console.log("[Digevito] Cerrando bot...");
  client.destroy();
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("[Digevito] Cerrando bot...");
  client.destroy();
  process.exit(0);
});

process.on("unhandledRejection", (err) => {
  console.error("[Digevito] Promesa rechazada sin manejar:", err);
});
