import { ButtonInteraction } from "discord.js";
import { BUTTON_IDS, SUPPORT_OFFICIAL_URL } from "../utils/constants.js";
import { solveCaseById, reopenCaseById, trackWebEscalation } from "../services/database.js";
import { clearActiveCase } from "../services/context.js";
import {
  buildSolvedEmbed,
  buildAlreadySolvedEmbed,
  buildReopenedEmbed,
  buildWebEscalationEmbed,
  buildSupportButtons,
  buildInProgressButtons,
} from "../utils/embeds.js";

function parseButtonId(customId: string): { action: string; caseId: number | null } {
  const colonIdx = customId.indexOf(":");
  if (colonIdx === -1) return { action: customId, caseId: null };
  const action = customId.slice(0, colonIdx);
  const caseId = parseInt(customId.slice(colonIdx + 1), 10);
  return { action, caseId: isNaN(caseId) ? null : caseId };
}

export async function handleButtonInteraction(interaction: ButtonInteraction): Promise<void> {
  const { action, caseId } = parseButtonId(interaction.customId);

  if (action === BUTTON_IDS.SOLVED) {
    await handleSolvedButton(interaction, caseId);
  } else if (action === BUTTON_IDS.REOPEN) {
    await handleReopenButton(interaction, caseId);
  } else if (action === BUTTON_IDS.ESCALATE) {
    await handleEscalateButton(interaction, caseId);
  }
}

async function handleSolvedButton(interaction: ButtonInteraction, caseId: number | null): Promise<void> {
  const isAuthor = await checkIsAuthor(interaction);

  if (!isAuthor) {
    await interaction.reply({
      content: "Solo el autor del mensaje puede marcar el caso como solucionado.",
      flags: 64,
    });
    return;
  }

  if (!caseId) {
    await interaction.reply({ content: "No se pudo identificar el caso.", flags: 64 });
    return;
  }

  const updatedCase = await solveCaseById(caseId);

  if (!updatedCase) {
    await interaction.update({
      embeds: interaction.message.embeds,
      components: [buildSupportButtons(true, caseId)],
    });
    await interaction.followUp({ embeds: [buildAlreadySolvedEmbed()], flags: 64 });
    return;
  }

  // Clear active case from context so next message creates a fresh case
  clearActiveCase(updatedCase.userId, updatedCase.channelId);

  await interaction.update({
    embeds: interaction.message.embeds,
    components: [buildSupportButtons(true, caseId)],
  });

  await interaction.followUp({ embeds: [buildSolvedEmbed()] });
}

async function handleReopenButton(interaction: ButtonInteraction, caseId: number | null): Promise<void> {
  const isAuthor = await checkIsAuthor(interaction);

  if (!isAuthor) {
    await interaction.reply({
      content: "Solo el autor del mensaje puede reabrir este caso.",
      flags: 64,
    });
    return;
  }

  if (!caseId) {
    await interaction.reply({ content: "No se pudo identificar el caso.", flags: 64 });
    return;
  }

  const updatedCase = await reopenCaseById(caseId);

  if (!updatedCase) {
    await interaction.reply({
      content: "No se pudo reabrir el caso. Es posible que ya esté abierto.",
      flags: 64,
    });
    return;
  }

  await interaction.update({
    embeds: interaction.message.embeds,
    components: [buildInProgressButtons(caseId)],
  });

  await interaction.followUp({ embeds: [buildReopenedEmbed()] });
}

async function handleEscalateButton(interaction: ButtonInteraction, caseId: number | null): Promise<void> {
  if (!caseId) {
    await interaction.reply({
      content: `📞 **Soporte Oficial Digevo**\n\n🔗 ${SUPPORT_OFFICIAL_URL}\n\nMenciona tu problema al agente para agilizar la atención.`,
      flags: 64,
    });
    return;
  }

  const updated = await trackWebEscalation(caseId);

  if (updated) {
    clearActiveCase(updated.userId, updated.channelId);
    await interaction.reply({
      embeds: [buildWebEscalationEmbed(caseId)],
      flags: 64,
    });
    console.log(`[ButtonHandler] Escalamiento a soporte web Digevo | #${caseId}`);
  } else {
    await interaction.reply({
      content: `📞 **Soporte Oficial Digevo**\n\n🔗 ${SUPPORT_OFFICIAL_URL}\n\nMenciona tu caso #${caseId} al agente.`,
      flags: 64,
    });
  }
}

async function checkIsAuthor(interaction: ButtonInteraction): Promise<boolean> {
  const message = interaction.message;
  try {
    if (message.reference?.messageId) {
      const originalMessage = await interaction.channel?.messages.fetch(message.reference.messageId);
      return originalMessage?.author.id === interaction.user.id;
    }
    return interaction.user.id === message.interaction?.user.id;
  } catch {
    return false;
  }
}
