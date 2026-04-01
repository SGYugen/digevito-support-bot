import { Message, ChannelType } from "discord.js";
import { handleSupportMessage } from "../../handlers/supportHandler.js";

const SUPPORT_CHANNEL_ID = process.env.DISCORD_SUPPORT_CHANNEL_ID!;

export async function onMessageCreate(message: Message): Promise<void> {
  if (message.author.bot) return;

  const channelId = message.channelId;

  if (channelId === SUPPORT_CHANNEL_ID) {
    await handleSupportMessage(message);
    return;
  }

  if (
    message.channel.type === ChannelType.PublicThread &&
    message.channel.parentId === SUPPORT_CHANNEL_ID
  ) {
    await handleSupportMessage(message);
  }
}
