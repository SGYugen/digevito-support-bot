import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { markFalsePositive, getCaseById } from "../../services/database.js";
import { COLORS, COMMANDS } from "../../utils/constants.js";

export const data = new SlashCommandBuilder()
  .setName(COMMANDS.MARCAR_FALSO)
  .setDescription("Marcar un caso como falso positivo (solo moderadores)")
  .addIntegerOption((opt) =>
    opt
      .setName("caso_id")
      .setDescription("ID del caso a marcar como falso positivo")
      .setRequired(true)
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: 64 });

  const caseId = interaction.options.getInteger("caso_id", true);
  const existing = await getCaseById(caseId);

  if (!existing) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.error)
      .setTitle("❌ Caso no encontrado")
      .setDescription(`No se encontró el caso con ID **${caseId}**.`)
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
    return;
  }

  if (existing.isFalsePositive) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.warning)
      .setTitle("⚠️ Ya marcado")
      .setDescription(`El caso **#${caseId}** ya estaba marcado como falso positivo.`)
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
    return;
  }

  await markFalsePositive(caseId);

  const embed = new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle("✅ Caso marcado como falso positivo")
    .addFields(
      { name: "ID del caso", value: String(caseId), inline: true },
      { name: "Query original", value: existing.originalQuery.slice(0, 200) || "N/A" }
    )
    .setFooter({ text: `Moderador: ${interaction.user.tag}` })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
