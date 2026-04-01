import {
  Interaction,
  ButtonInteraction,
  ChatInputCommandInteraction,
  GuildMember,
} from "discord.js";
import { handleButtonInteraction } from "../../handlers/buttonHandler.js";
import { commands } from "../commands/index.js";
import { COLORS } from "../../utils/constants.js";
import { EmbedBuilder } from "discord.js";

const MOD_ROLE_ID = process.env.DISCORD_MOD_ROLE_ID!;

export async function onInteractionCreate(interaction: Interaction): Promise<void> {
  if (interaction.isButton()) {
    await handleButtonInteraction(interaction as ButtonInteraction);
    return;
  }

  if (interaction.isChatInputCommand()) {
    await handleCommandInteraction(interaction as ChatInputCommandInteraction);
    return;
  }
}

async function handleCommandInteraction(interaction: ChatInputCommandInteraction): Promise<void> {
  const command = commands.get(interaction.commandName);
  if (!command) return;

  const member = interaction.member as GuildMember | null;
  const hasModRole = member?.roles?.cache?.has(MOD_ROLE_ID) ?? false;
  const isAdmin = member?.permissions?.has("Administrator") ?? false;

  if (!hasModRole && !isAdmin) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.error)
      .setTitle("🚫 Acceso denegado")
      .setDescription("Este comando es solo para moderadores.")
      .setTimestamp();
    await interaction.reply({ embeds: [embed], flags: 64 });
    return;
  }

  try {
    await command.execute(interaction);
  } catch (err) {
    console.error(`[Commands] Error en /${interaction.commandName}:`, err);
    const errorEmbed = new EmbedBuilder()
      .setColor(COLORS.error)
      .setTitle("❌ Error")
      .setDescription("Ocurrió un error al ejecutar el comando. Intenta de nuevo.")
      .setTimestamp();

    if (interaction.replied || interaction.deferred) {
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    } else {
      await interaction.reply({ embeds: [errorEmbed], flags: 64 }).catch(() => {});
    }
  }
}
