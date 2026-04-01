import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
} from "discord.js";
import { getGlobalStats } from "../../services/database.js";
import { buildStatsEmbed } from "../../utils/embeds.js";
import { COMMANDS } from "../../utils/constants.js";

export const data = new SlashCommandBuilder()
  .setName(COMMANDS.STATS)
  .setDescription("Ver estadísticas globales de Digevito (solo moderadores)");

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: 64 });
  const stats = await getGlobalStats();
  const embed = buildStatsEmbed(stats);
  await interaction.editReply({ embeds: [embed] });
}
