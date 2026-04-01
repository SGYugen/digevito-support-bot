import { Message, ThreadChannel } from "discord.js";
import { analyzeMessage, generateSolution, generateEscalationSummary } from "../services/ai.js";
import { searchWithPriority } from "../services/search.js";
import {
  getOrCreateProblem,
  saveSolution,
  getSolutionForProblem,
  createCase,
  updateCaseMessageId,
  searchKnowledgeBase,
  incrementEscalation,
} from "../services/database.js";
import {
  addToContext,
  setCurrentProblem,
  getContext,
  setLastBotMessage,
  setActiveCase,
  clearActiveCase,
} from "../services/context.js";
import {
  buildSupportEmbed,
  buildPaymentEmbed,
  buildOffTopicEmbed,
  buildToxicEmbed,
  buildSupportButtons,
  buildInProgressButtons,
  buildEscalationEmbed,
  buildEscalationButtons,
  buildPaymentButtons,
} from "../utils/embeds.js";
import { ESCALATION_THRESHOLD } from "../utils/constants.js";
import type { DigevitoKnowledge } from "@workspace/db/schema";

export async function handleSupportMessage(
  message: Message,
  threadTitle?: string
): Promise<void> {
  const userId = message.author.id;
  const channelId = message.channelId;
  const content = threadTitle
    ? `[Título del foro: ${threadTitle}] ${message.content}`
    : message.content;

  if (!content.trim()) return;

  const typingInterval = setInterval(() => {
    message.channel.sendTyping().catch(() => {});
  }, 5000);
  message.channel.sendTyping().catch(() => {});

  try {
    const analysis = await analyzeMessage(content);
    addToContext(userId, channelId, "user", content);

    if (analysis.isToxic) {
      clearInterval(typingInterval);
      await message.reply({ embeds: [buildToxicEmbed()] });
      return;
    }

    // --- Lock previous bot reply button while new query is in progress ---
    const ctx = getContext(userId, channelId);
    if (ctx.lastBotMessageId && ctx.activeCaseId) {
      try {
        const prevMsg = await message.channel.messages.fetch(ctx.lastBotMessageId);
        if (prevMsg && prevMsg.components.length > 0) {
          await prevMsg.edit({ components: [buildInProgressButtons(ctx.activeCaseId)] });
        }
      } catch {
        // Previous message not found or can't be edited — silently continue
      }
    }

    if (analysis.isPaymentRelated) {
      clearInterval(typingInterval);

      // Create case for payment/account topics so escalation can be tracked
      const paymentProblem = await getOrCreateProblem(analysis.title || "Consulta de pago/cuenta/membresía", content);
      const sentMsg = await message.reply({
        embeds: [buildPaymentEmbed()],
        components: [buildPaymentButtons()],
      });

      const paymentCase = await createCase({
        problemId: paymentProblem.id,
        messageId: sentMsg.id,
        channelId,
        threadId: message.channel instanceof ThreadChannel ? channelId : undefined,
        userId,
        guildId: message.guildId ?? "",
        originalQuery: content.slice(0, 1000),
      });

      // Update embed with case ID and button with case ID for tracking
      await sentMsg.edit({
        embeds: [buildPaymentEmbed(paymentCase.id)],
        components: [buildPaymentButtons(paymentCase.id)],
      });

      setActiveCase(userId, channelId, paymentCase.id);
      setLastBotMessage(userId, channelId, sentMsg.id);
      console.log(`[SupportHandler] Pago/cuenta → caso #${paymentCase.id}`);
      return;
    }

    if (analysis.isOffTopic) {
      clearInterval(typingInterval);
      await message.reply({ embeds: [buildOffTopicEmbed()] });
      return;
    }

    const problem = await getOrCreateProblem(analysis.title, content);
    const assistantTurns = ctx.messages.filter((m) => m.role === "assistant").length;
    const isEscalating = assistantTurns >= ESCALATION_THRESHOLD;

    if (isEscalating) {
      // --- ESCALATION FLOW ---
      const stepsTriedText = ctx.messages
        .filter((m) => m.role === "assistant")
        .map((m, i) => `Intento ${i + 1}: ${m.content.slice(0, 150)}`)
        .join("\n");

      const summary = await generateEscalationSummary(
        analysis.title,
        analysis.errorCode,
        ctx.messages.filter((m) => m.role === "assistant").map((m) => m.content)
      );

      // Reuse existing case if available, else create new one
      const activeCaseId = ctx.activeCaseId;
      let caseId: number;

      if (activeCaseId) {
        caseId = activeCaseId;
        const sentMessage = await message.reply({
          embeds: [buildEscalationEmbed(summary, analysis.title, analysis.errorCode, stepsTriedText, caseId)],
          components: [buildEscalationButtons(caseId)],
        });
        await updateCaseMessageId(caseId, sentMessage.id);
        setLastBotMessage(userId, channelId, sentMessage.id);
      } else {
        const sentMessage = await message.reply({
          embeds: [buildEscalationEmbed(summary, analysis.title, analysis.errorCode, stepsTriedText)],
          components: [buildEscalationButtons()],
        });

        const newCase = await createCase({
          problemId: problem.id,
          messageId: sentMessage.id,
          channelId,
          threadId: message.channel instanceof ThreadChannel ? channelId : undefined,
          userId,
          guildId: message.guildId ?? "",
          originalQuery: content.slice(0, 1000),
        });

        caseId = newCase.id;
        await sentMessage.edit({
          embeds: [buildEscalationEmbed(summary, analysis.title, analysis.errorCode, stepsTriedText, caseId)],
          components: [buildEscalationButtons(caseId)],
        });
        setLastBotMessage(userId, channelId, sentMessage.id);
      }

      await incrementEscalation(problem.id);
      addToContext(userId, channelId, "assistant", `[DERIVADO A SOPORTE] ${summary}`);
      console.log(`[SupportHandler] Escalado → "${analysis.title}" (caso #${caseId})`);
      clearInterval(typingInterval);
      return;
    }

    // --- NORMAL SUPPORT FLOW ---
    const existingSolution = await getSolutionForProblem(problem.id);

    let solution;
    if (existingSolution && assistantTurns === 0) {
      solution = {
        title: problem.title,
        description: existingSolution.description,
        causeDescription: existingSolution.causeDescription,
        steps: existingSolution.steps,
        source: "db" as const,
      };
    } else {
      // 1. Search internal knowledge base (PRIORITY)
      const kbArticles = await searchKnowledgeBase(content);
      let searchContext = "";
      let officialArticles: Array<{ title: string; url: string }> | undefined;

      if (kbArticles.length > 0) {
        searchContext = formatKnowledgeContext(kbArticles);
        officialArticles = kbArticles.map((a) => ({ title: a.title, url: a.url }));
        console.log(`[SupportHandler] KB: ${kbArticles.length} artículo(s) → "${analysis.title}"`);
      } else {
        // 2. Search NVIDIA official pages first, then fall back to general DDG
        const { results: webResults, source: webSource } = await searchWithPriority(analysis.title);
        searchContext = webResults.map((r) => `- ${r.title}: ${r.snippet}`).join("\n");
        console.log(`[SupportHandler] Web [${webSource}] → "${analysis.title}"`);
      }

      solution = await generateSolution(analysis, userId, channelId, searchContext);

      if (officialArticles && officialArticles.length > 0) {
        solution.source = "kb";
        solution.officialArticles = officialArticles;
        solution.sourceUrl = officialArticles[0].url;
      }

      if (!existingSolution) {
        await saveSolution({
          problemId: problem.id,
          description: solution.description,
          causeDescription: solution.causeDescription,
          steps: solution.steps,
          source: solution.source === "kb" ? "ai" : solution.source,
        });
      }
    }

    // Reuse existing case or create a new one (Issue 2)
    let caseId: number;

    if (ctx.activeCaseId) {
      // Continue the same case — just update the messageId to the new reply
      const sentMessage = await message.reply({
        embeds: [buildSupportEmbed(solution, ctx.activeCaseId)],
        components: [buildSupportButtons(false, ctx.activeCaseId)],
      });
      await updateCaseMessageId(ctx.activeCaseId, sentMessage.id);
      caseId = ctx.activeCaseId;
      setLastBotMessage(userId, channelId, sentMessage.id);
    } else {
      // First message in this session — create a new case
      const sentMessage = await message.reply({
        embeds: [buildSupportEmbed(solution)],
        components: [buildSupportButtons(false)],
      });

      const newCase = await createCase({
        problemId: problem.id,
        messageId: sentMessage.id,
        channelId,
        threadId: message.channel instanceof ThreadChannel ? channelId : undefined,
        userId,
        guildId: message.guildId ?? "",
        originalQuery: content.slice(0, 1000),
      });

      caseId = newCase.id;
      await sentMessage.edit({
        embeds: [buildSupportEmbed(solution, caseId)],
        components: [buildSupportButtons(false, caseId)],
      });

      setActiveCase(userId, channelId, caseId);
      setLastBotMessage(userId, channelId, sentMessage.id);
    }

    addToContext(userId, channelId, "assistant", solution.description);
    setCurrentProblem(userId, channelId, problem.title);
    console.log(`[SupportHandler] Respuesta → "${analysis.title}" (caso #${caseId}, intento ${assistantTurns + 1})`);
  } catch (err) {
    clearInterval(typingInterval);
    console.error("[SupportHandler] Error:", err);
    await message.reply({
      content: "⚠️ Tuve un problema al procesar tu consulta. Por favor intenta de nuevo o contacta a un moderador.",
    });
    return;
  }

  clearInterval(typingInterval);
}

function formatKnowledgeContext(articles: DigevitoKnowledge[]): string {
  const lines: string[] = ["=== BASE DE CONOCIMIENTO OFICIAL GEFORCE NOW ===", ""];

  for (const art of articles) {
    lines.push(`ARTÍCULO: ${art.title}`);
    lines.push(`Servicio afectado: ${art.servicio}`);
    lines.push(`Tipo: ${art.tipo}`);
    lines.push(`Descripción oficial: ${art.description}`);
    lines.push(`Enlace para más detalles: ${art.url}`);
    lines.push("");
  }

  return lines.join("\n");
}
