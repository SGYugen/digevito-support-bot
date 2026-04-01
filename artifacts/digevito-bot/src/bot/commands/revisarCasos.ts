import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
} from "discord.js";
import { getOpenCasesGrouped } from "../../services/database.js";
import { buildOpenCasesEmbed } from "../../utils/embeds.js";
import { COMMANDS } from "../../utils/constants.js";

export const data = new SlashCommandBuilder()
  .setName(COMMANDS.REVISAR_CASOS)
  .setDescription("Ver casos abiertos agrupados por problema (solo moderadores)");

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: 64 });

  const groups = await getOpenCasesGrouped();
  const guildId = interaction.guildId ?? "";

  const embed = buildOpenCasesEmbed(groups, guildId);
  await interaction.editReply({ embeds: [embed] });
}
