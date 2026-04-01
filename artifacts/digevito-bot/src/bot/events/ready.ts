import { Client, REST, Routes } from "discord.js";
import { commandsArray } from "../commands/index.js";
import { startScheduler } from "../../services/scheduler.js";

export async function onReady(client: Client): Promise<void> {
  console.log(`[Digevito] ✅ Bot conectado como ${client.user?.tag}`);

  const token = process.env.DISCORD_TOKEN!;
  const guildId = process.env.DISCORD_GUILD_ID!;
  const clientId = client.user!.id;

  const rest = new REST().setToken(token);

  try {
    console.log("[Digevito] Registrando comandos de barra...");
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
      body: commandsArray,
    });
    console.log(`[Digevito] ✅ ${commandsArray.length} comandos registrados en el servidor.`);
  } catch (err) {
    console.error("[Digevito] Error al registrar comandos:", err);
  }

  startScheduler(client);
  console.log("[Digevito] 🎮 Digevito está listo para ayudar en GeForce NOW LATAM!");
}
