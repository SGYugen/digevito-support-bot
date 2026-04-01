import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { deleteCase } from "../../services/database.js";
import { COLORS, COMMANDS } from "../../utils/constants.js";

export const data = new SlashCommandBuilder()
  .setName(COMMANDS.BORRAR_CASO)
  .setDescription("Elimina un caso y lo borra de todas las estadísticas (solo moderadores)")
  .addIntegerOption((opt) =>
    opt
      .setName("caso_id")
      .setDescription("ID del caso a borrar permanentemente")
      .setRequired(true)
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: 64 });

  const caseId = interaction.options.getInteger("caso_id", true);
  const deleted = await deleteCase(caseId);

  if (!deleted) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.error)
      .setTitle("❌ Caso no encontrado")
      .setDescription(`No se encontró el caso con ID **#${caseId}**.`)
      .setTimestamp();
    await interaction.editReply({ embeds: [embed] });
    return;
  }

  const embed = new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle("🗑️ Caso eliminado")
    .setDescription(`El caso **#${caseId}** fue eliminado permanentemente de todas las estadísticas.`)
    .addFields(
      { name: "Consulta original", value: deleted.originalQuery.slice(0, 200) || "N/A" },
      { name: "Usuario", value: `<@${deleted.userId}>`, inline: true },
      { name: "Eliminado por", value: `${interaction.user.tag}`, inline: true }
    )
    .setFooter({ text: "Las ocurrencias del problema fueron decrementadas automáticamente." })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}
