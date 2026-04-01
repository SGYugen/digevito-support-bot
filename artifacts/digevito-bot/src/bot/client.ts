import { Client, GatewayIntentBits, Partials } from "discord.js";
import { onReady } from "./events/ready.js";
import { onMessageCreate } from "./events/messageCreate.js";
import { onThreadCreate } from "./events/threadCreate.js";
import { onInteractionCreate } from "./events/interactionCreate.js";

export function createClient(): Client {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMembers,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
  });

  client.once("clientReady", (c) => onReady(c));
  client.on("messageCreate", (msg) => onMessageCreate(msg).catch(console.error));
  client.on("threadCreate", (thread, newlyCreated) =>
    onThreadCreate(thread, newlyCreated).catch(console.error)
  );
  client.on("interactionCreate", (interaction) =>
    onInteractionCreate(interaction).catch(console.error)
  );

  client.on("error", (err) => console.error("[Discord] Error:", err));
  client.on("warn", (msg) => console.warn("[Discord] Advertencia:", msg));

  return client;
}
