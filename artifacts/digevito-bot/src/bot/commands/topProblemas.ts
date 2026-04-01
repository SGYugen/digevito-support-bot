import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ActionRowBuilder,
  ComponentType,
} from "discord.js";
import { getTopProblems } from "../../services/database.js";
import { buildTopProblemsEmbed } from "../../utils/embeds.js";
import { COMMANDS } from "../../utils/constants.js";
import type { ProblemStats } from "../../types/index.js";

export const data = new SlashCommandBuilder()
  .setName(COMMANDS.TOP_PROBLEMAS)
  .setDescription("Ver los problemas más reportados (solo moderadores)")
  .addStringOption((opt) =>
    opt
      .setName("periodo")
      .setDescription("Período a consultar")
      .setRequired(true)
      .addChoices(
        { name: "Esta semana", value: "week" },
        { name: "Este mes", value: "month" }
      )
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  await interaction.deferReply({ flags: 64 });

  const period = interaction.options.getString("periodo", true) as "week" | "month";
  const problems = await getTopProblems(period, 15);
  const embed = buildTopProblemsEmbed(problems, period);

  if (problems.length === 0) {
    await interaction.editReply({ embeds: [embed] });
    return;
  }

  const options = problems.slice(0, 25).map((p: ProblemStats) =>
    new StringSelectMenuOptionBuilder()
      .setLabel(p.title.slice(0, 100))
      .setValue(String(p.problemId))
      .setDescription(`${p.occurrences} reportes · ${p.solvedCount} resueltos`)
  );

  const select = new StringSelectMenuBuilder()
    .setCustomId("top_problem_detail")
    .setPlaceholder("Ver detalle de un problema...")
    .addOptions(options);

  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);

  const reply = await interaction.editReply({ embeds: [embed], components: [row] });

  const collector = reply.createMessageComponentCollector({
    componentType: ComponentType.StringSelect,
    time: 60_000,
  });

  collector.on("collect", async (i) => {
    if (i.user.id !== interaction.user.id) {
      await i.reply({ content: "Solo el moderador que usó el comando puede seleccionar.", flags: 64 });
      return;
    }
    const selectedId = i.values[0];
    const selected = problems.find((p) => String(p.problemId) === selectedId);
    if (selected) {
      await i.update({
        content: `**Detalle: ${selected.title}**\n> 🔢 ${selected.occurrences} reportes · ✅ ${selected.solvedCount} resueltos · ⏳ ${selected.openCount} abiertos`,
        embeds: [embed],
        components: [row],
      });
    }
  });

  collector.on("end", () => {
    interaction.editReply({ components: [] }).catch(() => {});
  });
}
