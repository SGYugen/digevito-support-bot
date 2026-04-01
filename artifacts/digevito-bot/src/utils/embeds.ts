import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import { COLORS, BUTTON_IDS, SUPPORT_OFFICIAL_URL } from "./constants.js";
import type { SolutionResult, ProblemStats, OpenCaseGroup } from "../types/index.js";

const DISCLAIMER =
  "⚠️ Respuesta automatizada por IA. En caso de dudas contacta al soporte oficial.";

export function buildSupportEmbed(solution: SolutionResult, caseId?: number): EmbedBuilder {
  const title = solution.title.length > 256 ? solution.title.slice(0, 253) + "..." : solution.title;

  const stepsText = solution.steps
    .map((step, i) => `**${i + 1}.** ${step}`)
    .join("\n");

  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`🎮 ${title}`)
    .setDescription(`${solution.description}\n\n**Causa probable:** ${solution.causeDescription}`)
    .addFields({ name: "🚀 Solución paso a paso", value: stepsText || "Visita el soporte oficial." });

  if (caseId) {
    embed.addFields({ name: "🆔 Caso", value: `#${caseId}`, inline: true });
  }

  if (solution.source === "kb" && solution.officialArticles && solution.officialArticles.length > 0) {
    const articleLinks = solution.officialArticles
      .slice(0, 3)
      .map((a) => `• [${a.title.length > 60 ? a.title.slice(0, 57) + "..." : a.title}](${a.url})`)
      .join("\n");
    embed.addFields({ name: "📌 Artículos oficiales NVIDIA", value: articleLinks });
  } else if (solution.source === "db") {
    embed.addFields({
      name: "📚 Fuente",
      value: `Base de datos interna · [Soporte Oficial NVIDIA](https://www.nvidia.com/es-la/geforce-now/)`,
    });
  }

  embed
    .setFooter({ text: `${DISCLAIMER}${solution.source === "kb" ? " · Basado en soporte oficial NVIDIA." : ""}` })
    .setTimestamp();

  return embed;
}

export function buildEscalationEmbed(
  summary: string,
  problemTitle: string,
  errorCode: string | null,
  stepsTriedText: string,
  caseId?: number
): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(COLORS.escalation)
    .setTitle("🆘 Derivado a Soporte Oficial")
    .setDescription(summary)
    .addFields(
      {
        name: "📋 Problema reportado",
        value: errorCode ? `${problemTitle} \`${errorCode}\`` : problemTitle,
      },
      {
        name: "🔧 Pasos ya intentados",
        value: stepsTriedText.slice(0, 1000) || "Múltiples soluciones generales",
      },
      {
        name: "🌐 Soporte Oficial Digevo",
        value: `Haz clic en el botón de abajo para ir al soporte:\n${SUPPORT_OFFICIAL_URL}`,
      }
    )
    .setFooter({
      text: `Comparte el ID del caso con el equipo de soporte.${caseId ? ` Caso #${caseId}` : ""}`,
    })
    .setTimestamp();

  if (caseId) {
    embed.addFields({ name: "🆔 Caso", value: `#${caseId}`, inline: true });
  }

  return embed;
}

export function buildPaymentEmbed(caseId?: number): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle("💳 Tema de pagos, membresía o cuenta")
    .setDescription(
      "Para temas de **pagos, membresías o cuentas** debes contactar directamente con el soporte oficial de Digevo. 💳\n\n" +
      `🌐 ${SUPPORT_OFFICIAL_URL}\n\nPresiona el botón para que te registremos y redirigirnos al soporte.`
    )
    .setFooter({ text: DISCLAIMER })
    .setTimestamp();

  if (caseId) {
    embed.addFields({ name: "🆔 Caso", value: `#${caseId}`, inline: true });
  }

  return embed;
}

export function buildOffTopicEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(COLORS.info)
    .setTitle("🚨 Canal de soporte GeForce NOW")
    .setDescription(
      "¡Hey! Este canal es solo para soporte de GeForce NOW (Digevo) 🎮\n" +
      "Intentemos mantenerlo enfocado para ayudarte mejor 🙌\n\n" +
      "Si fue un error mío, puedes avisar a un moderador 👀"
    )
    .setTimestamp();
}

export function buildToxicEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(COLORS.error)
    .setTitle("🚫 Advertencia")
    .setDescription(
      "Mantengamos el respeto. De lo contrario tu actitud será reportada. Revisa las reglas🚫"
    )
    .setTimestamp();
}

export function buildSolvedEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle("✅ ¡Caso resuelto!")
    .setDescription("🎉 ¡Buenísimo! Lo marco como solucionado y lo guardo para ayudar a otros.\n*Si fue un error, usa el botón ↩️ Reabrir.*")
    .setTimestamp();
}

export function buildReopenedEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle("↩️ Caso reabierto")
    .setDescription("El caso fue reabierto. ¿Sigues con el problema? Cuéntame más detalles y buscaré otra solución 🎮")
    .setTimestamp();
}

export function buildAlreadySolvedEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(COLORS.neutral)
    .setTitle("ℹ️ Ya resuelto")
    .setDescription("Este caso ya estaba marcado como resuelto. ✅")
    .setTimestamp();
}

export function buildWebEscalationEmbed(caseId?: number): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle("📞 Redirigiendo a soporte oficial")
    .setDescription(
      `Tu caso ha sido registrado como **Escalamiento a soporte web Digevo${caseId ? ` | #${caseId}` : ""}**.\n\n` +
      `Haz clic en el link para ir al soporte oficial:\n🔗 **[${SUPPORT_OFFICIAL_URL}](${SUPPORT_OFFICIAL_URL})**\n\n` +
      `Menciona tu ID de caso al agente para agilizar la atención.`
    )
    .setTimestamp();
}

export function buildSupportButtons(isSolved: boolean, caseId?: number): ActionRowBuilder<ButtonBuilder> {
  const row = new ActionRowBuilder<ButtonBuilder>();
  const escalateId = caseId ? `${BUTTON_IDS.ESCALATE}:${caseId}` : BUTTON_IDS.ESCALATE;
  const solvedId = caseId ? `${BUTTON_IDS.SOLVED}:${caseId}` : BUTTON_IDS.SOLVED;
  const reopenId = caseId ? `${BUTTON_IDS.REOPEN}:${caseId}` : BUTTON_IDS.REOPEN;

  if (isSolved) {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(solvedId)
        .setLabel("✅ Resuelto")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true),
      new ButtonBuilder()
        .setCustomId(reopenId)
        .setLabel("↩️ Reabrir")
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId(escalateId)
        .setLabel("🆘 Soporte Digevo")
        .setStyle(ButtonStyle.Secondary)
    );
  } else {
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(solvedId)
        .setLabel("✅ Marcar como solucionado")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(escalateId)
        .setLabel("🆘 Soporte Digevo")
        .setStyle(ButtonStyle.Danger)
    );
  }

  return row;
}

export function buildInProgressButtons(caseId?: number): ActionRowBuilder<ButtonBuilder> {
  const escalateId = caseId ? `${BUTTON_IDS.ESCALATE}:${caseId}` : BUTTON_IDS.ESCALATE;
  const solvedId = caseId ? `${BUTTON_IDS.SOLVED}:${caseId}` : BUTTON_IDS.SOLVED;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(solvedId)
      .setLabel("🔒 Consulta en curso")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId(escalateId)
      .setLabel("🆘 Soporte Digevo")
      .setStyle(ButtonStyle.Danger)
  );
}

export function buildEscalationButtons(caseId?: number): ActionRowBuilder<ButtonBuilder> {
  const escalateId = caseId ? `${BUTTON_IDS.ESCALATE}:${caseId}` : BUTTON_IDS.ESCALATE;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(escalateId)
      .setLabel("🆘 Ir a Soporte Oficial Digevo")
      .setStyle(ButtonStyle.Danger)
  );
}

export function buildPaymentButtons(caseId?: number): ActionRowBuilder<ButtonBuilder> {
  const escalateId = caseId ? `${BUTTON_IDS.ESCALATE}:${caseId}` : BUTTON_IDS.ESCALATE;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(escalateId)
      .setLabel("🆘 Ir a Soporte Oficial Digevo")
      .setStyle(ButtonStyle.Danger)
  );
}

export function buildStatsEmbed(stats: {
  totalCases: number;
  solvedCases: number;
  totalProblems: number;
  solutionRate: number;
}): EmbedBuilder {
  const bar = buildProgressBar(stats.solutionRate);

  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle("📊 Estadísticas de Digevito")
    .addFields(
      { name: "📋 Total de casos", value: `${stats.totalCases}`, inline: true },
      { name: "✅ Resueltos", value: `${stats.solvedCases}`, inline: true },
      { name: "📚 Problemas únicos", value: `${stats.totalProblems}`, inline: true },
      { name: "📈 Tasa de solución", value: `${bar} ${stats.solutionRate}%` }
    )
    .setTimestamp();
}

export function buildTopProblemsEmbed(
  problems: ProblemStats[],
  period: "week" | "month"
): EmbedBuilder {
  const periodLabel = period === "week" ? "semana" : "mes";
  const emoji = period === "week" ? "📅" : "📆";

  const description =
    problems.length === 0
      ? "Sin datos para este período."
      : problems
          .map(
            (p, i) =>
              `**${i + 1}.** ${p.title}\n` +
              `└ 🔢 ${p.occurrences} reportes · ✅ ${p.solvedCount} resueltos · ⏳ ${p.openCount} abiertos${p.escalationCount > 0 ? ` · 🆘 ${p.escalationCount} escalados web` : ""}`
          )
          .join("\n\n");

  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`${emoji} Top problemas de la ${periodLabel}`)
    .setDescription(description)
    .setTimestamp();
}

export function buildOpenCasesEmbed(groups: OpenCaseGroup[], guildId: string): EmbedBuilder {
  if (groups.length === 0) {
    return new EmbedBuilder()
      .setColor(COLORS.success)
      .setTitle("🎉 Sin casos abiertos")
      .setDescription("¡No hay casos de soporte pendientes! Todo al día. ✅")
      .setTimestamp();
  }

  const totalCases = groups.reduce((sum, g) => sum + g.count, 0);

  const embed = new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle(`⏳ Casos abiertos: ${totalCases} (${groups.length} problemas distintos)`)
    .setFooter({ text: "Usa /borrar-caso <id> para eliminar un caso de las estadísticas" })
    .setTimestamp();

  for (const group of groups.slice(0, 10)) {
    const userLines = group.cases
      .map((c) => {
        const msgLink = `https://discord.com/channels/${guildId}/${c.channelId}/${c.messageId}`;
        const date = c.createdAt.toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit" });
        return `> <@${c.userId}> · [ver respuesta](${msgLink}) · ${date} · #${c.id}`;
      })
      .join("\n");

    const extraCount = group.count - group.cases.length;
    const countLabel = extraCount > 0 ? `\n> _...y ${extraCount} más_` : "";

    embed.addFields({
      name: `🔴 ${group.count}x — ${group.problemTitle.length > 80 ? group.problemTitle.slice(0, 77) + "..." : group.problemTitle}`,
      value: `${userLines}${countLabel}`,
    });
  }

  return embed;
}

export function buildWeeklyReportEmbed(
  reportText: string,
  stats: { totalCases: number; solvedCases: number; solutionRate: number },
  topProblems: ProblemStats[]
): EmbedBuilder {
  const topText =
    topProblems.length === 0
      ? "Sin datos esta semana."
      : topProblems
          .slice(0, 5)
          .map((p, i) => `**${i + 1}.** ${p.title} (${p.occurrences}x)`)
          .join("\n");

  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle("📊 Reporte Semanal Digevito")
    .setDescription(reportText)
    .addFields(
      { name: "📋 Casos esta semana", value: `${stats.totalCases}`, inline: true },
      { name: "✅ Resueltos", value: `${stats.solvedCases}`, inline: true },
      { name: "📈 Tasa de solución", value: `${stats.solutionRate}%`, inline: true },
      { name: "🔥 Top 5 problemas", value: topText }
    )
    .setFooter({ text: "Reporte automático semanal de Digevito" })
    .setTimestamp();
}

function buildProgressBar(percentage: number): string {
  const filled = Math.round(percentage / 10);
  const empty = 10 - filled;
  return "█".repeat(filled) + "░".repeat(empty);
}
