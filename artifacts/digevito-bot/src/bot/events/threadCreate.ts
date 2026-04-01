import { ThreadChannel, ChannelType } from "discord.js";
import { handleSupportMessage } from "../../handlers/supportHandler.js";

const FORUM_CHANNEL_ID = process.env.DISCORD_FORUM_CHANNEL_ID!;

export async function onThreadCreate(thread: ThreadChannel, newlyCreated: boolean): Promise<void> {
  if (!newlyCreated) return;

  if (thread.parentId !== FORUM_CHANNEL_ID) return;

  if (thread.type !== ChannelType.PublicThread) return;

  try {
    await thread.join();

    await new Promise((r) => setTimeout(r, 1500));

    const messages = await thread.messages.fetch({ limit: 5 });
    const starterMessage = messages
      .filter((m) => !m.author.bot)
      .sort((a, b) => a.createdTimestamp - b.createdTimestamp)
      .first();

    if (!starterMessage) return;

    await handleSupportMessage(starterMessage, thread.name);
  } catch (err) {
    console.error("[ThreadCreate] Error al procesar nuevo post de foro:", err);
  }
}
