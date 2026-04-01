import cron from "node-cron";
import type { Client, TextChannel } from "discord.js";
import { getTopProblems, getGlobalStats } from "./database.js";
import { generateWeeklyReportText } from "./ai.js";
import { buildWeeklyReportEmbed } from "../utils/embeds.js";

export function startScheduler(client: Client): void {
  const reportChannelId = process.env.DISCORD_REPORT_CHANNEL_ID;
  if (!reportChannelId) {
    console.warn("[Scheduler] DISCORD_REPORT_CHANNEL_ID no configurado. Reportes deshabilitados.");
    return;
  }

  cron.schedule(
    "0 10 * * 0",
    async () => {
      try {
        await sendWeeklyReport(client, reportChannelId);
      } catch (err) {
        console.error("[Scheduler] Error al enviar reporte semanal:", err);
      }
    },
    { timezone: "America/Santiago" }
  );

  console.log("[Scheduler] Reporte semanal programado para los domingos a las 10:00 AM (Chile)");
}

export async function sendWeeklyReport(client: Client, channelId: string): Promise<void> {
  const channel = client.channels.cache.get(channelId) as TextChannel | undefined;
  if (!channel) {
    console.error("[Scheduler] Canal de reportes no encontrado:", channelId);
    return;
  }

  const [topProblems, stats] = await Promise.all([
    getTopProblems("week"),
    getGlobalStats(),
  ]);

  const weekCutoff = new Date();
  weekCutoff.setDate(weekCutoff.getDate() - 7);

  const weekStats = {
    totalCases: topProblems.reduce((s, p) => s + p.occurrences, 0),
    solvedCases: topProblems.reduce((s, p) => s + p.solvedCount, 0),
    solutionRate:
      topProblems.reduce((s, p) => s + p.occurrences, 0) > 0
        ? Math.round(
            (topProblems.reduce((s, p) => s + p.solvedCount, 0) /
              topProblems.reduce((s, p) => s + p.occurrences, 0)) *
              100
          )
        : 0,
  };

  const reportText = await generateWeeklyReportText(
    weekStats.totalCases,
    weekStats.solvedCases,
    topProblems.map((p) => ({ title: p.title, occurrences: p.occurrences }))
  );

  const embed = buildWeeklyReportEmbed(reportText, weekStats, topProblems);

  await channel.send({
    content: "📊 **Reporte semanal automático de Digevito**",
    embeds: [embed],
  });
}
